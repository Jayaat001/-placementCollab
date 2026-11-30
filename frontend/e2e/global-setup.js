import fs from "node:fs";
import path from "node:path";
import { adminToken, deleteE2E, overview } from "./cleanup-lib.js";

export default async function globalSetup() {
  const dir = path.resolve(process.cwd(), "e2e-results");
  fs.mkdirSync(path.join(dir, "screenshots"), { recursive: true });
  fs.rmSync(path.join(dir, "observed-issues.jsonl"), { force: true });
  // Servers must already be running; fail fast with a clear message if not.
  for (const url of ["http://localhost:5173", "http://localhost:5000/api/auth/me"]) {
    try {
      await fetch(url);
    } catch {
      throw new Error(`Server not reachable at ${url} — start the frontend/backend first (this suite never starts them).`);
    }
  }
  const token = await adminToken();
  const preClean = await deleteE2E(token); // leftovers from an aborted earlier run
  const baseline = await overview(token);
  fs.writeFileSync(path.join(dir, "baseline.json"), JSON.stringify({ at: new Date().toISOString(), preClean, baseline }, null, 2));
}
