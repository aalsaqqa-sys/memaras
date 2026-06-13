import {
  autoLayoutPlan,
  createFallbackPlan,
  ensureRequiredSpaces,
  normalizePlan,
  validateFinalPlan
} from "../src/shared/planning.js";
import type { ProjectRequirements } from "../src/shared/types.js";

const requirements: ProjectRequirements = {
  projectType: "villa",
  city: "Riyadh",
  style: "Modern Saudi Najdi",
  plotAreaSqm: 980,
  builtAreaSqm: 588,
  floorsCount: 3,
  bedrooms: 5,
  majlis: true,
  familyLiving: true,
  kitchen: true,
  maidRoom: true,
  laundry: true,
  parkingCars: 2,
  garden: true,
  outdoorSeating: true,
  elevator: false,
  specialRequirements: "privacy, shaded outdoor area, Saudi family layout"
};

const plan = autoLayoutPlan(ensureRequiredSpaces(normalizePlan(createFallbackPlan(requirements), requirements), requirements), requirements);
const validation = validateFinalPlan(plan, requirements);

console.log(JSON.stringify({ validation, floors: plan.floors.map((floor) => ({ floor: floor.floorName, spaces: floor.spaces.length })) }, null, 2));

if (!validation.ok) {
  throw new Error(`Acceptance scenario failed: ${validation.issues.concat(validation.overlapIssues).join("; ")}`);
}

if (plan.floors.length !== 3) throw new Error("Expected exactly 3 floors.");
if (validation.generatedBedrooms < 5) throw new Error("Expected at least 5 bedrooms.");
if (validation.overlapIssues.length > 0) throw new Error("Expected no overlap issues.");
