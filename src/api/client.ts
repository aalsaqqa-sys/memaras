import type { GeneratedImage, ProjectRecord, ProjectRequirements, RenderType, ValidationResult } from "../shared/types";

export interface GenerateDesignResponse {
  message: string;
  project: ProjectRecord;
  validation: ValidationResult;
}

export async function generateDesign(requirements: ProjectRequirements): Promise<GenerateDesignResponse> {
  const response = await fetch("/api/generate-design", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requirements)
  });
  const payload = await response.json();
  if (!response.ok) {
    const error = new Error(payload.message || "تعذر الاتصال بخدمة الذكاء الاصطناعي. حاول مرة أخرى.") as Error & {
      validation?: ValidationResult;
    };
    error.validation = payload.validation;
    throw error;
  }
  return payload as GenerateDesignResponse;
}

export async function getProject(projectId: string): Promise<ProjectRecord> {
  const response = await fetch(`/api/projects/${projectId}`);
  if (!response.ok) throw new Error("Project not found");
  const payload = await response.json();
  return payload.project as ProjectRecord;
}

export async function listProjects(): Promise<ProjectRecord[]> {
  const response = await fetch("/api/projects");
  if (!response.ok) return [];
  const payload = await response.json();
  return payload.projects as ProjectRecord[];
}

export async function generateImage(input: {
  projectId: string;
  renderType: RenderType;
  floorLevel?: number;
}): Promise<{ image: GeneratedImage; project: ProjectRecord }> {
  const response = await fetch("/api/generate-image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message || "تعذر توليد الصورة. حاول مرة أخرى.");
  return payload as { image: GeneratedImage; project: ProjectRecord };
}
