import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import OpenAI from "openai";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import {
  autoLayoutPlan,
  calculateQuantities,
  createFallbackPlan,
  ensureRequiredSpaces,
  estimateCost,
  normalizePlan,
  validateFinalPlan
} from "../src/shared/planning.js";
import type { ArchitecturalPlan, ProjectRecord, ProjectRequirements, RenderType } from "../src/shared/types.js";
import { buildImagePrompt, buildPlanningPrompt, architecturalPlanSchema, PLANNING_SYSTEM_PROMPT } from "./prompts.js";
import { addProjectImage, getProject, listProjects, saveProject } from "./store.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 8787);
const isDev = process.env.NODE_ENV !== "production";
const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : undefined;

app.use(cors());
app.use(express.json({ limit: "25mb" }));

const requirementsSchema = z.object({
  projectType: z.enum(["villa", "residential_building", "office", "commercial"]).default("villa"),
  city: z.string().min(1),
  style: z.string().min(1),
  plotAreaSqm: z.coerce.number().positive(),
  builtAreaSqm: z.coerce.number().positive(),
  floorsCount: z.coerce.number().int().min(1).max(6),
  bedrooms: z.coerce.number().int().min(0).max(30),
  bathrooms: z.coerce.number().int().min(0).max(40).optional(),
  majlis: z.coerce.boolean(),
  familyLiving: z.coerce.boolean(),
  kitchen: z.coerce.boolean(),
  maidRoom: z.coerce.boolean(),
  laundry: z.coerce.boolean(),
  parkingCars: z.coerce.number().int().min(0).max(20),
  garden: z.coerce.boolean(),
  outdoorSeating: z.coerce.boolean(),
  elevator: z.coerce.boolean(),
  specialRequirements: z.string().optional(),
  budget: z.coerce.number().positive().optional(),
  plotWidth: z.coerce.number().positive().optional(),
  plotHeight: z.coerce.number().positive().optional()
});

const imageRequestSchema = z.object({
  projectId: z.string().min(1),
  renderType: z.enum([
    "ai_2d_plan",
    "ai_3d_isometric",
    "exterior_photorealistic",
    "interior_majlis",
    "interior_kitchen",
    "night_facade"
  ]),
  floorLevel: z.coerce.number().int().optional(),
  finalPlan: z.any().optional(),
  requirements: requirementsSchema.optional()
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "meamar-ai-studio" });
});

app.get("/api/projects", async (_req, res) => {
  res.json({ projects: await listProjects() });
});

app.get("/api/projects/:id", async (req, res) => {
  const project = await getProject(req.params.id);
  if (!project) return res.status(404).json({ message: "Project not found" });
  return res.json({ project });
});

app.post("/api/generate-design", async (req, res) => {
  const parsed = requirementsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid project requirements", details: parsed.error.flatten() });
  }

  const requirements = parsed.data;
  debug("input payload", requirements);

  let previousIssues: string[] = [];
  let lastValidation = validateFinalPlan(autoLayoutPlan(ensureRequiredSpaces(createFallbackPlan(requirements), requirements), requirements), requirements);

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const rawPlan = await getPlanningDraft(requirements, previousIssues);
      debug("raw OpenAI response", rawPlan);

      const normalized = normalizePlan(rawPlan, requirements);
      debug("normalized plan", normalized);
      const repaired = ensureRequiredSpaces(normalized, requirements);
      debug("repaired plan", repaired);
      const laidOut = autoLayoutPlan(repaired, requirements);
      debug("auto-layout plan", laidOut);
      const validation = validateFinalPlan(laidOut, requirements);
      debug("validation issues", validation);
      lastValidation = validation;

      if (validation.ok) {
        const now = new Date().toISOString();
        const quantities = calculateQuantities(laidOut);
        const costEstimate = estimateCost(laidOut, requirements);
        const project: ProjectRecord = {
          id: randomUUID(),
          name: `${requirements.style} ${projectTypeLabel(requirements.projectType)} - ${requirements.city}`,
          requirements,
          finalPlan: laidOut,
          validation,
          quantities,
          costEstimate,
          images: [],
          createdAt: now,
          updatedAt: now
        };
        await saveProject(project);
        return res.json({
          message: "تم توليد التصميم بنجاح.",
          project,
          finalPlan: laidOut,
          validation
        });
      }

      previousIssues = [...validation.issues, ...validation.missingSpaces, ...validation.overlapIssues];
    } catch (error) {
      if (openai) {
        console.error("OpenAI planning failed", error);
        return res.status(502).json({ message: "تعذر الاتصال بخدمة الذكاء الاصطناعي. حاول مرة أخرى." });
      }
      previousIssues = previousIssues.concat("Local fallback draft failed validation.");
    }
  }

  return res.status(422).json({
    message: "التصميم لم يطابق المتطلبات حتى بعد التصحيح التلقائي. جرّب إعادة التوليد أو تعديل المتطلبات.",
    validation: lastValidation
  });
});

app.post("/api/generate-image", async (req, res) => {
  const parsed = imageRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid image request", details: parsed.error.flatten() });
  }

  const { projectId, renderType, floorLevel } = parsed.data;
  const project = await getProject(projectId);
  if (!project) return res.status(404).json({ message: "Project not found" });

  const finalPlan = (parsed.data.finalPlan as ArchitecturalPlan | undefined) || project.finalPlan;
  const requirements = parsed.data.requirements || project.requirements;
  const prompt = buildImagePrompt(renderType, finalPlan, requirements, floorLevel);
  debug("image prompt", prompt);

  try {
    const imageUrl = openai ? await generateOpenAIImage(prompt) : createPlaceholderImage(renderType, prompt);
    debug("image response status", { renderType, hasImage: Boolean(imageUrl), usedOpenAI: Boolean(openai) });
    const image = {
      id: randomUUID(),
      projectId,
      renderType,
      floorLevel,
      prompt,
      imageUrl,
      createdAt: new Date().toISOString()
    };
    const updatedProject = await addProjectImage(projectId, image);
    return res.json({ image, project: updatedProject });
  } catch (error) {
    console.error("Image generation failed", error);
    return res.status(502).json({ message: "تعذر توليد الصورة. حاول مرة أخرى." });
  }
});

const distPath = join(process.cwd(), "dist");
if (!isDev && existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get(/.*/, (_req, res) => res.sendFile(join(distPath, "index.html")));
}

app.listen(port, () => {
  console.log(`Meamar AI Studio API listening on http://localhost:${port}`);
});

async function getPlanningDraft(requirements: ProjectRequirements, previousIssues: string[]): Promise<Partial<ArchitecturalPlan>> {
  const prompt = buildPlanningPrompt(requirements, previousIssues);
  debug("OpenAI prompt", { system: PLANNING_SYSTEM_PROMPT, user: prompt });

  if (!openai) {
    return createFallbackPlan(requirements);
  }

  const model = process.env.OPENAI_PLANNING_MODEL || "gpt-4.1";
  const completion = await openai.chat.completions.create({
    model,
    messages: [
      { role: "system", content: PLANNING_SYSTEM_PROMPT },
      { role: "user", content: prompt }
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "architectural_plan",
        schema: architecturalPlanSchema,
        strict: false
      }
    } as never
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error("OpenAI returned an empty planning response.");
  return JSON.parse(content) as Partial<ArchitecturalPlan>;
}

async function generateOpenAIImage(prompt: string): Promise<string> {
  if (!openai) return createPlaceholderImage("exterior_photorealistic", prompt);
  const model = process.env.OPENAI_IMAGE_MODEL || "gpt-image-1";
  const response = await openai.images.generate({
    model,
    prompt,
    size: "1024x1024"
  });
  const first = response.data?.[0];
  if (!first) throw new Error("OpenAI returned no image data.");
  if ("b64_json" in first && first.b64_json) return `data:image/png;base64,${first.b64_json}`;
  if ("url" in first && first.url) return first.url;
  throw new Error("OpenAI returned an unsupported image payload.");
}

function createPlaceholderImage(renderType: RenderType, prompt: string): string {
  const title = renderType.replace(/_/g, " ");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    <rect width="1024" height="1024" fill="#f5ead8"/>
    <rect x="96" y="160" width="832" height="580" rx="34" fill="#fffaf1" stroke="#8a5d2e" stroke-width="8"/>
    <path d="M180 646 L512 320 L844 646 Z" fill="#c69455" opacity="0.22"/>
    <path d="M260 646 L260 470 L764 470 L764 646" fill="none" stroke="#422d18" stroke-width="18" stroke-linejoin="round"/>
    <text x="512" y="805" text-anchor="middle" font-family="Arial" font-size="42" fill="#422d18">Meamar AI Studio</text>
    <text x="512" y="865" text-anchor="middle" font-family="Arial" font-size="30" fill="#8a5d2e">${escapeXml(title)}</text>
    <text x="512" y="910" text-anchor="middle" font-family="Arial" font-size="20" fill="#8a5d2e">Set OPENAI_API_KEY to generate real AI images</text>
    <desc>${escapeXml(prompt.slice(0, 1500))}</desc>
  </svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

function projectTypeLabel(projectType: ProjectRequirements["projectType"]): string {
  return projectType === "villa"
    ? "Villa"
    : projectType === "office"
      ? "Office"
      : projectType === "commercial"
        ? "Commercial"
        : "Residential Building";
}

function debug(label: string, value: unknown) {
  if (!isDev) return;
  console.log(`[debug:${label}]`, JSON.stringify(value, null, 2));
}

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (char) => {
    switch (char) {
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "&":
        return "&amp;";
      case "'":
        return "&apos;";
      case '"':
        return "&quot;";
      default:
        return char;
    }
  });
}
