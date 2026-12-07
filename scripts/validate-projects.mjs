#!/usr/bin/env node
// Validates every projects/*/project.json (+ required files). Exit code 1 on any problem.
import { loadProjects } from "./lib/projects.mjs";
const projects = loadProjects();
let bad = 0;
for (const p of projects) {
  if (p.errors.length) {
    bad++;
    console.error(`✗ ${p.slug}`);
    p.errors.forEach((e) => console.error(`    ${e}`));
  } else console.log(`✓ ${p.slug}`);
}
if (!projects.length) {
  console.error("no projects found");
  process.exit(1);
}
process.exit(bad ? 1 : 0);
