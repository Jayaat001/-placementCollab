const { api, loginAs, makeResource } = require("./helpers");
const Activity = require("../src/models/Activity");
const PlacementApplication = require("../src/models/PlacementApplication");

describe("GET /api/placement/resources", () => {
  it.each(["student", "user", "admin"])("is readable by %s and filterable by category", async (role) => {
    await makeResource({ companyName: "Quant", role: "Percentages", category: "aptitude" });
    await makeResource({ companyName: "TCS", role: "ASE", category: "company" });
    const { auth } = await loginAs(role);
    let res = await api().get("/api/placement/resources").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(Object.keys(res.body.data[0])).toEqual(expect.arrayContaining(["_id", "companyName", "role", "description", "category", "isSample"]));
    res = await api().get("/api/placement/resources?category=aptitude").set(auth);
    expect(res.body.data.map((r) => r.companyName)).toEqual(["Quant"]);
  });

  it("returns 400 for an unknown category and 401 without token", async () => {
    const { auth } = await loginAs("student");
    expect((await api().get("/api/placement/resources?category=sports").set(auth)).status).toBe(400);
    expect((await api().get("/api/placement/resources")).status).toBe(401);
  });
});

describe("placement applications", () => {
  it("creates (default Saved), lists newest first with populated resource", async () => {
    const r1 = await makeResource({ companyName: "Infosys" });
    const r2 = await makeResource({ companyName: "Wipro" });
    const { auth } = await loginAs("student");

    const c1 = await api().post("/api/placement/applications").set(auth).send({ resourceId: String(r1._id) });
    expect(c1.status).toBe(201);
    expect(c1.body.data).toMatchObject({ applicationStatus: "Saved", notes: "", resource: { _id: String(r1._id), companyName: "Infosys" } });
    expect(c1.body.data.user).toBeUndefined();

    const c2 = await api().post("/api/placement/applications").set(auth).send({ resourceId: String(r2._id), applicationStatus: "Applied", notes: "via portal" });
    expect(c2.body.data).toMatchObject({ applicationStatus: "Applied", notes: "via portal" });

    const list = await api().get("/api/placement/applications").set(auth);
    expect(list.status).toBe(200);
    expect(list.body.data.map((a) => a.resource.companyName)).toEqual(["Wipro", "Infosys"]);
  });

  it("returns 409 for a duplicate and 404 for a missing resource", async () => {
    const r = await makeResource();
    const { auth } = await loginAs("student");
    await api().post("/api/placement/applications").set(auth).send({ resourceId: String(r._id) });
    expect((await api().post("/api/placement/applications").set(auth).send({ resourceId: String(r._id) })).status).toBe(409);
    expect((await api().post("/api/placement/applications").set(auth).send({ resourceId: "64b000000000000000000000" })).status).toBe(404);
  });

  it("returns 400 for invalid resourceId or status", async () => {
    const r = await makeResource();
    const { auth } = await loginAs("student");
    expect((await api().post("/api/placement/applications").set(auth).send({})).status).toBe(400);
    const res = await api().post("/api/placement/applications").set(auth).send({ resourceId: String(r._id), applicationStatus: "Hired" });
    expect(res.status).toBe(400);
    expect(res.body.errors.applicationStatus).toBeDefined();
  });

  it("PATCH updates status/notes and logs placement_updated", async () => {
    const r = await makeResource({ companyName: "TCS" });
    const { user, auth } = await loginAs("student");
    const app = (await api().post("/api/placement/applications").set(auth).send({ resourceId: String(r._id) })).body.data;

    const res = await api().patch(`/api/placement/applications/${app._id}`).set(auth).send({ applicationStatus: "Interview", notes: "Round 2" });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ _id: app._id, applicationStatus: "Interview", notes: "Round 2", resource: { companyName: "TCS" } });
    const acts = await Activity.find({ user: user._id, activityType: "placement_updated" }).lean();
    expect(acts).toHaveLength(1);
    expect(acts[0].meta).toMatchObject({ companyName: "TCS", from: "Saved", to: "Interview" });

    expect((await api().patch(`/api/placement/applications/${app._id}`).set(auth).send({ applicationStatus: "Nope" })).status).toBe(400);
  });

  it("another student's application is 404 for PATCH and DELETE", async () => {
    const r = await makeResource();
    const owner = await loginAs("student");
    const intruder = await loginAs("student");
    const app = (await api().post("/api/placement/applications").set(owner.auth).send({ resourceId: String(r._id) })).body.data;

    expect((await api().patch(`/api/placement/applications/${app._id}`).set(intruder.auth).send({ notes: "x" })).status).toBe(404);
    expect((await api().delete(`/api/placement/applications/${app._id}`).set(intruder.auth)).status).toBe(404);
    expect((await api().get("/api/placement/applications").set(intruder.auth)).body.data).toEqual([]);

    const del = await api().delete(`/api/placement/applications/${app._id}`).set(owner.auth);
    expect(del.status).toBe(200);
    expect(del.body.data).toBeNull();
    expect(await PlacementApplication.countDocuments()).toBe(0);
  });

  it("returns 401 / 403 for non-students", async () => {
    expect((await api().get("/api/placement/applications")).status).toBe(401);
    for (const role of ["user", "admin"]) {
      const { auth } = await loginAs(role);
      expect((await api().get("/api/placement/applications").set(auth)).status).toBe(403);
      expect((await api().post("/api/placement/applications").set(auth).send({})).status).toBe(403);
    }
  });
});
