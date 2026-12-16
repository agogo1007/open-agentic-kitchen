// Publishes the kitchen's hazard and control catalogue as plain JSON, for other kitchens
// and other agent networks to build on. The page and the network read js/data.js; this
// script is how that data leaves the site.
//
// Usage, from the salama folder:
//   node tools/export-hazards.mjs          write safety-data/hazards.json
//   node tools/export-hazards.mjs --check  fail if the file is out of date
import { readFile, writeFile } from "node:fs/promises";
import { ALLERGENS, KITCHEN, PROCESS_STEPS, PRODUCTS, STATIONS } from "../js/data.js";

const root = new URL("../", import.meta.url);
const out = new URL("safety-data/hazards.json", root);
const check = process.argv.includes("--check");

// The published file is one object with a stated schema version, so a consumer can tell
// what it is reading.
const document = {
  schemaVersion: 1,
  title: "Hazard and control catalogue for a small bakery and home kitchen",
  description: "One entry per process step, with the hazard, the control, the critical limit, the monitoring, the corrective action and the record. Built for a home kitchen in Egypt that sells to shops. Follows the Codex HACCP principles (CXC 1-1969, revised 2020) that Egypt's NFSA rules are built on.",
  licence: "MIT",
  publisher: KITCHEN.name,
  publishedFor: "The Open Agentic Web Challenge",
  caution: "This is a starting point for a small kitchen, not a substitute for an official inspection or for advice from a food safety professional.",
  standards: KITCHEN.standards,
  allergenVocabulary: ALLERGENS,
  processSteps: Object.entries(PROCESS_STEPS).map(([id, step]) => ({
    id: id,
    name: step.name,
    kind: step.kind,
    criticalControlPoint: step.ccp,
    hazard: step.hazard,
    control: step.control,
    criticalLimit: step.criticalLimit,
    monitoring: step.monitoring,
    corrective: step.corrective,
    record: step.record,
  })),
  monitoringStations: STATIONS.map((station) => ({
    id: station.id,
    name: station.name,
    unit: station.unit,
    minimum: station.min,
    maximum: station.max,
    rule: station.rule,
    corrective: station.corrective,
  })),
  workedExamples: PRODUCTS.map((product) => ({
    productId: product.id,
    name: product.name,
    nameAr: product.nameAr,
    ingredients: product.ingredients,
    allergens: product.allergens,
    mayContain: product.mayContain,
    mayContainWhy: product.mayContainWhy,
    storage: product.storage,
    shelfLife: product.shelfLife,
    steps: product.steps,
  })),
};

const text = `${JSON.stringify(document, null, 2)}\n`;

if (check) {
  let current = "";
  try {
    current = await readFile(out, "utf8");
  } catch (error) {
    console.error("safety-data/hazards.json is missing. Run this script without --check.");
    process.exit(1);
  }
  if (current !== text) {
    console.error("safety-data/hazards.json is out of date with js/data.js. Run this script.");
    process.exit(1);
  }
  console.log("safety-data/hazards.json matches js/data.js.");
} else {
  await writeFile(out, text);
  console.log(`Wrote safety-data/hazards.json: ${document.processSteps.length} process steps, ${document.monitoringStations.length} stations, ${document.workedExamples.length} worked examples.`);
}
