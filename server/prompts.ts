import type { ArchitecturalPlan, ProjectRequirements, RenderType } from "../src/shared/types.js";

export const PLANNING_SYSTEM_PROMPT = `You are an architectural space planning engine for Saudi residential projects.

Your job is to generate a structured architectural concept plan in valid JSON only.

You must strictly follow the user's project requirements.

You are responsible for architectural programming, room schedule, room distribution, approximate room dimensions, adjacencies, circulation logic, and Saudi residential design logic.

You are not responsible for final exact x/y geometry. The application will calculate final coordinates using an auto-layout engine.

Rules:
1. Respect the exact requested number of floors.
2. The floors array must contain exactly the requested number of floors.
3. Respect the requested bedroom count.
4. Respect all required spaces.
5. Respect the selected city and architectural style.
6. Create complete floor plans, not isolated room blocks.
7. Include circulation/corridor/lobby for every floor.
8. Include stairs for every floor.
9. Keep stairs in a consistent logical location across floors.
10. Include bathrooms where logically required.
11. Include a guest bathroom near the majlis if majlis is requested.
12. Include maid room and laundry/service zone if requested.
13. Include parking if requested.
14. Include garden/outdoor seating if requested.
15. Use realistic room sizes in meters.
16. Distribute spaces logically across all requested floors.
17. Do not leave floors mostly empty.
18. Do not silently remove requirements.
19. If a requirement cannot be satisfied, list it in missing_requirements.
20. Return valid JSON only. No prose outside JSON.

Saudi villa layout logic:
- Ground floor usually includes entrance, majlis, guest bathroom, dining, kitchen, family living, maid/laundry/service spaces, parking, garden, and outdoor seating if requested.
- Upper floors include bedrooms, bathrooms, family lounge, stairs, and circulation.
- Maintain privacy between guest/public areas and family areas.
- Use shaded outdoor areas suitable for Saudi climate.
- For Najdi or Saudi styles, include design assumptions related to privacy, courtyards, shaded openings, beige stone, and geometric patterns.`;

export function buildPlanningPrompt(requirements: ProjectRequirements, previousIssues: string[] = []): string {
  const issueBlock = previousIssues.length
    ? `\nPrevious validation issues to correct:\n${previousIssues.map((issue) => `- ${issue}`).join("\n")}\n`
    : "";

  return `User project requirements:
- Project type: ${requirements.projectType}
- City: ${requirements.city}
- Style: ${requirements.style}
- Plot area sqm: ${requirements.plotAreaSqm}
- Built-up area sqm: ${requirements.builtAreaSqm}
- Floors count: ${requirements.floorsCount}
- Bedrooms: ${requirements.bedrooms}
- Bathrooms: ${requirements.bathrooms ?? "not specified"}
- Majlis: ${requirements.majlis}
- Family living: ${requirements.familyLiving}
- Kitchen: ${requirements.kitchen}
- Maid room: ${requirements.maidRoom}
- Laundry: ${requirements.laundry}
- Parking cars: ${requirements.parkingCars}
- Garden: ${requirements.garden}
- Outdoor seating: ${requirements.outdoorSeating}
- Elevator: ${requirements.elevator}
- Budget: ${requirements.budget ?? "not specified"}
- Special requirements: ${requirements.specialRequirements || "none"}${issueBlock}

Return a complete architectural plan in the required JSON schema.
Do not include final x/y coordinates; use zero if required by schema.`;
}

export const architecturalPlanSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    projectSummary: { type: "string" },
    designAssumptions: { type: "array", items: { type: "string" } },
    missingRequirements: { type: "array", items: { type: "string" } },
    complianceCheck: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          label: { type: "string" },
          labelAr: { type: "string" },
          status: { type: "string", enum: ["pass", "warning", "fail"] },
          notes: { type: "string" }
        },
        required: ["label", "labelAr", "status", "notes"]
      }
    },
    floors: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          floorName: { type: "string" },
          floorNameAr: { type: "string" },
          floorLevel: { type: "number" },
          targetAreaSqm: { type: "number" },
          actualAreaSqm: { type: "number" },
          verticalCore: {
            type: "object",
            additionalProperties: true,
            properties: {
              stairs: {
                type: "object",
                additionalProperties: true,
                properties: {
                  x: { type: "number" },
                  y: { type: "number" },
                  widthM: { type: "number" },
                  lengthM: { type: "number" }
                }
              }
            }
          },
          spaces: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: true,
              properties: {
                id: { type: "string" },
                name: { type: "string" },
                nameAr: { type: "string" },
                type: { type: "string" },
                normalizedType: { type: "string" },
                widthM: { type: "number" },
                lengthM: { type: "number" },
                areaSqm: { type: "number" },
                x: { type: "number" },
                y: { type: "number" },
                adjacentTo: { type: "array", items: { type: "string" } },
                windows: { type: "array", items: { type: "object", additionalProperties: true } },
                doors: { type: "array", items: { type: "object", additionalProperties: true } },
                isExternal: { type: "boolean" },
                floorLevel: { type: "number" }
              },
              required: ["name", "nameAr", "type", "widthM", "lengthM", "areaSqm", "adjacentTo"]
            }
          }
        },
        required: ["floorName", "floorNameAr", "floorLevel", "spaces"]
      }
    }
  },
  required: ["projectSummary", "designAssumptions", "floors", "complianceCheck", "missingRequirements"]
} as const;

export function buildImagePrompt(
  renderType: RenderType,
  plan: ArchitecturalPlan,
  requirements: ProjectRequirements,
  floorLevel?: number
): string {
  const selectedFloor = typeof floorLevel === "number" ? plan.floors.find((floor) => floor.floorLevel === floorLevel) : undefined;
  const compactPlan = JSON.stringify({
    summary: plan.projectSummary,
    floor: selectedFloor || plan.floors,
    style: requirements.style,
    city: requirements.city,
    spaces: (selectedFloor ? selectedFloor.spaces : plan.floors.flatMap((floor) => floor.spaces)).map((space) => ({
      name: space.name,
      nameAr: space.nameAr,
      type: space.normalizedType,
      widthM: space.widthM,
      lengthM: space.lengthM,
      areaSqm: space.areaSqm,
      floorLevel: space.floorLevel
    }))
  });

  if (renderType === "ai_2d_plan") {
    return `Create a clean professional architectural 2D floor plan image for the selected floor based strictly on the provided architectural JSON. Use black walls, clear room labels, doors, windows, stairs, dimensions, and professional architectural drawing style. Do not add random rooms. Do not change the provided room list. No watermark. No UI elements.\n\nArchitectural JSON:\n${compactPlan}`;
  }

  if (renderType === "ai_3d_isometric") {
    return `Create a professional isometric 3D dollhouse architectural visualization based strictly on the provided architectural JSON. Show rooms, walls, floor levels, stairs, windows, doors, and modern Saudi residential design logic. No text labels. No watermark. No cartoon style. No low-poly style.\n\nArchitectural JSON:\n${compactPlan}`;
  }

  if (renderType === "interior_majlis") {
    return `Create a photorealistic Saudi majlis interior render in ${requirements.city}, based on the approved villa design JSON. Use elegant modern Saudi/Najdi details, privacy-oriented layout, warm neutral materials, realistic lighting, premium cushions, coffee service, no text, no watermark.\n\nArchitectural JSON:\n${compactPlan}`;
  }

  if (renderType === "interior_kitchen") {
    return `Create a photorealistic modern Saudi villa kitchen interior based on the approved architectural design JSON. Show premium cabinetry, family-scale kitchen planning, realistic materials, soft daylight, no text, no watermark.\n\nArchitectural JSON:\n${compactPlan}`;
  }

  if (renderType === "night_facade") {
    return `Create a photorealistic night facade render of a ${requirements.style} Saudi villa in Riyadh based on the approved architectural design JSON. Warm exterior lighting, shaded openings, boundary wall, driveway, native landscaping, realistic materials and shadows, no text, no watermark.\n\nArchitectural JSON:\n${compactPlan}`;
  }

  return `Create a photorealistic architectural visualization of a modern Saudi villa in Riyadh based on the approved architectural design JSON.

Requirements:
- Saudi residential villa
- Riyadh context
- Selected architectural style: ${requirements.style}
- Warm beige limestone or Riyadh stone if suitable
- Privacy-oriented Saudi family layout
- Shaded windows
- Boundary wall
- Driveway and parking
- Native landscaping
- Palm trees and desert plants
- Realistic sunlight
- Realistic materials and shadows
- Professional real estate photography
- High-end architectural render quality

Avoid:
- cartoon
- low-poly
- schematic 3D
- floorplan
- text
- watermark
- unrealistic proportions
- fantasy architecture

Architectural JSON:
${compactPlan}`;
}
