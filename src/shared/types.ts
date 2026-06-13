export type ProjectType = "villa" | "residential_building" | "office" | "commercial";

export type RenderType =
  | "ai_2d_plan"
  | "ai_3d_isometric"
  | "exterior_photorealistic"
  | "interior_majlis"
  | "interior_kitchen"
  | "night_facade";

export interface ProjectRequirements {
  projectType: ProjectType;
  city: string;
  style: string;
  plotAreaSqm: number;
  builtAreaSqm: number;
  floorsCount: number;
  bedrooms: number;
  bathrooms?: number;
  majlis: boolean;
  familyLiving: boolean;
  kitchen: boolean;
  maidRoom: boolean;
  laundry: boolean;
  parkingCars: number;
  garden: boolean;
  outdoorSeating: boolean;
  elevator: boolean;
  specialRequirements?: string;
  budget?: number;
  plotWidth?: number;
  plotHeight?: number;
}

export interface ArchitecturalPlan {
  id?: string;
  projectSummary: string;
  designAssumptions: string[];
  floors: Floor[];
  complianceCheck: ComplianceCheck[];
  missingRequirements?: string[];
}

export interface Floor {
  floorName: string;
  floorNameAr: string;
  floorLevel: number;
  targetAreaSqm: number;
  actualAreaSqm: number;
  spaces: Space[];
  verticalCore: VerticalCore;
}

export interface Space {
  id: string;
  name: string;
  nameAr: string;
  type: string;
  normalizedType: string;
  widthM: number;
  lengthM: number;
  areaSqm: number;
  x: number;
  y: number;
  adjacentTo: string[];
  windows: Opening[];
  doors: Opening[];
  isExternal: boolean;
  floorLevel: number;
}

export interface Opening {
  side: "north" | "south" | "east" | "west";
  offsetM: number;
  widthM: number;
}

export interface VerticalCore {
  stairs: CoreElement;
  elevator?: CoreElement;
}

export interface CoreElement {
  x: number;
  y: number;
  widthM: number;
  lengthM: number;
}

export interface ComplianceCheck {
  label: string;
  labelAr: string;
  status: "pass" | "warning" | "fail";
  notes: string;
}

export interface ValidationResult {
  ok: boolean;
  issues: string[];
  warnings: string[];
  requestedFloors: number;
  generatedFloors: number;
  requestedBedrooms: number;
  generatedBedrooms: number;
  requestedBuiltArea: number;
  generatedBuiltArea: number;
  missingSpaces: string[];
  overlapIssues: string[];
}

export interface QuantityEstimate {
  wallsLengthM: number;
  floorAreaSqm: number;
  windowsCount: number;
  doorsCount: number;
  bathroomsCount: number;
  parkingCount: number;
}

export interface CostEstimate {
  qualityLevel: "economy" | "standard" | "premium";
  costPerSqm: number;
  totalCost: number;
  currency: "SAR";
  notes: string[];
}

export interface GeneratedImage {
  id: string;
  projectId: string;
  renderType: RenderType;
  floorLevel?: number;
  prompt: string;
  imageUrl: string;
  createdAt: string;
}

export interface ProjectRecord {
  id: string;
  name: string;
  requirements: ProjectRequirements;
  finalPlan: ArchitecturalPlan;
  validation: ValidationResult;
  quantities: QuantityEstimate;
  costEstimate: CostEstimate;
  images: GeneratedImage[];
  createdAt: string;
  updatedAt: string;
}

export interface BuildableArea {
  plotWidth: number;
  plotHeight: number;
  x: number;
  y: number;
  width: number;
  height: number;
  setbacks: {
    front: number;
    back: number;
    side: number;
  };
}
