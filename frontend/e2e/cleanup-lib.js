// Node-side helpers to find and delete E2E-created data via the admin API.
import { API, DEMO } from "./helpers.js";

const CONTENT = [
  { path: "/admin/dsa/questions", field: "title" },
  { path: "/admin/interview/questions", field: "question" },
  { path: "/admin/placement-resources", field: "companyName" },
  { path: "/admin/learning/topics", field: "title" },
  // parent collections last (they refuse deletion while they still have children)
  { path: "/admin/dsa/topics", field: "topicName" },
  { path: "/admin/interview/categories", field: "categoryName" },
  { path: "/admin/learning/paths", field: "language" },
];

export async function adminToken() {
  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: DEMO.admin.email, password: DEMO.admin.password }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`admin login failed: ${res.status} ${body.message}`);
  return body.data.token;
}

async function call(token, method, p) {
  const res = await fetch(`${API}${p}`, { method, headers: { Authorization: `Bearer ${token}` } });
  let body = null;
  try {
    body = await res.json();
  } catch {
    /* empty */
  }
  return { status: res.status, body };
}

async function listAll(token, p, q) {
  const out = [];
  for (let page = 1; page < 50; page++) {
    const { status, body } = await call(token, "GET", `${p}?q=${encodeURIComponent(q)}&limit=100&page=${page}`);
    if (status !== 200) throw new Error(`GET ${p} -> ${status} ${body?.message}`);
    out.push(...body.data);
    if (out.length >= (body.meta?.total ?? 0) || body.data.length === 0) break;
  }
  return out;
}

export async function findE2E(token) {
  const users = (await listAll(token, "/admin/users", "e2e.test")).filter((u) => /@e2e\.test$/i.test(u.email));
  const content = {};
  for (const c of CONTENT) {
    content[c.path] = (await listAll(token, c.path, "E2E")).filter((d) => String(d[c.field] || "").startsWith("E2E "));
  }
  return { users, content };
}

export async function deleteE2E(token) {
  const found = await findE2E(token);
  const result = { users: { found: found.users.length, deleted: 0, failed: [] }, content: {} };
  for (const [p, docs] of Object.entries(found.content)) {
    result.content[p] = { found: docs.length, deleted: 0, failed: [] };
    for (const d of docs) {
      const r = await call(token, "DELETE", `${p}/${d._id}`);
      if (r.status === 200) result.content[p].deleted++;
      else result.content[p].failed.push(`${d._id}: ${r.status} ${r.body?.message}`);
    }
  }
  for (const u of found.users) {
    const r = await call(token, "DELETE", `/admin/users/${u._id}`);
    if (r.status === 200) result.users.deleted++;
    else result.users.failed.push(`${u.email}: ${r.status} ${r.body?.message}`);
  }
  return result;
}

export async function overview(token) {
  const { body } = await call(token, "GET", "/admin/overview");
  return body?.data;
}
