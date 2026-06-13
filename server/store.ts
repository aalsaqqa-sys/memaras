import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { GeneratedImage, ProjectRecord } from "../src/shared/types.js";

const rootDir = process.cwd();
const dataDir = join(rootDir, "data");
const projectsPath = join(dataDir, "projects.json");

interface StoreData {
  projects: ProjectRecord[];
}

export async function listProjects(): Promise<ProjectRecord[]> {
  const data = await readStore();
  return data.projects.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getProject(projectId: string): Promise<ProjectRecord | undefined> {
  const data = await readStore();
  return data.projects.find((project) => project.id === projectId);
}

export async function saveProject(project: ProjectRecord): Promise<ProjectRecord> {
  const data = await readStore();
  const index = data.projects.findIndex((item) => item.id === project.id);
  if (index >= 0) data.projects[index] = project;
  else data.projects.push(project);
  await writeStore(data);
  return project;
}

export async function addProjectImage(projectId: string, image: GeneratedImage): Promise<ProjectRecord | undefined> {
  const data = await readStore();
  const project = data.projects.find((item) => item.id === projectId);
  if (!project) return undefined;
  project.images = [image, ...(project.images || [])];
  project.updatedAt = new Date().toISOString();
  await writeStore(data);
  return project;
}

async function readStore(): Promise<StoreData> {
  await mkdir(dataDir, { recursive: true });
  try {
    const raw = await readFile(projectsPath, "utf8");
    return JSON.parse(raw) as StoreData;
  } catch {
    return { projects: [] };
  }
}

async function writeStore(data: StoreData): Promise<void> {
  await mkdir(dataDir, { recursive: true });
  await writeFile(projectsPath, JSON.stringify(data, null, 2), "utf8");
}
