import fs from "node:fs";
import path from "node:path";
import { adminToken, deleteE2E, findE2E, overview } from "./cleanup-lib.js";

export default async function globalTeardown() {
  const dir = path.resolve(process.cwd(), "e2e-results");
  const token = await adminToken();
  const deleted = await deleteE2E(token);
  const remaining = await findE2E(token);
  const after = await overview(token);
  let baseline = null;
  try {
    baseline = JSON.parse(fs.readFileSync(path.join(dir, "baseline.json"), "utf8")).baseline;
  } catch {
    /* none */
  }
  const remainingCount = remaining.users.length + Object.values(remaining.content).reduce((s, l) => s + l.length, 0);
  const keys = ["totalUsers", "totalStudents", "totalGeneralUsers", "totalAdmins", "dsaQuestions", "interviewQuestions", "placementResources", "learningTopics"];
  const diff = baseline ? Object.fromEntries(keys.filter((k) => baseline[k] !== after[k]).map((k) => [k, { before: baseline[k], after: after[k] }])) : null;
  const report = { at: new Date().toISOString(), deleted, remainingCount, baseline, after, countsDifferFromBaseline: diff };
  fs.writeFileSync(path.join(dir, "cleanup.json"), JSON.stringify(report, null, 2));
  console.log(`\n[e2e cleanup] users deleted: ${deleted.users.deleted}/${deleted.users.found}; content deleted: ${Object.entries(deleted.content).map(([p, r]) => `${p}=${r.deleted}/${r.found}`).join(", ")}; remaining e2e records: ${remainingCount}; counts vs baseline: ${diff && Object.keys(diff).length ? JSON.stringify(diff) : "identical"}`);
  if (remainingCount > 0) throw new Error(`E2E cleanup incomplete: ${remainingCount} records remain`);
}
