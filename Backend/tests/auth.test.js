const jwt = require("jsonwebtoken");
const { api, createUser, loginAs } = require("./helpers");
const Activity = require("../src/models/Activity");

const USER_KEYS = ["_id", "name", "email", "role", "avatar", "isActive", "createdAt"].sort();

describe("POST /api/auth/register", () => {
  const valid = { name: "Asha", email: "asha@test.dev", password: "secret123" };

  it("registers a student by default and returns {token, user} in the envelope", async () => {
    const res = await api().post("/api/auth/register").send(valid);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user).toMatchObject({ email: "asha@test.dev", role: "student", isActive: true, avatar: "" });
    expect(Object.keys(res.body.data.user).sort()).toEqual(USER_KEYS);
    expect(res.body.data.user.id).toBeUndefined();
    expect(res.body.data.user.password).toBeUndefined();
  });

  it("issues a JWT with {id, role} that expires in 7 days", async () => {
    const res = await api().post("/api/auth/register").send(valid);
    const payload = jwt.decode(res.body.data.token);
    expect(payload).toMatchObject({ id: res.body.data.user._id, role: "student" });
    expect(payload.exp - payload.iat).toBe(7 * 24 * 60 * 60);
  });

  it("logs a register activity", async () => {
    const res = await api().post("/api/auth/register").send(valid);
    expect(await Activity.countDocuments({ user: res.body.data.user._id, activityType: "register" })).toBe(1);
  });

  it("allows the general 'user' role", async () => {
    const res = await api().post("/api/auth/register").send({ ...valid, role: "user" });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe("user");
  });

  it.each(["admin", "employer", "superuser"])("rejects self-registration as %s", async (role) => {
    const res = await api().post("/api/auth/register").send({ ...valid, role });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.role).toBeDefined();
  });

  it("rejects missing fields with a field error map", async () => {
    const res = await api().post("/api/auth/register").send({ email: "x@test.dev" });
    expect(res.status).toBe(400);
    expect(res.body.errors).toMatchObject({ name: expect.any(String), password: expect.any(String) });
  });

  it("rejects a short password and an invalid email", async () => {
    const res = await api().post("/api/auth/register").send({ name: "A", email: "nope", password: "123" });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.errors).sort()).toEqual(["email", "password"]);
  });

  it("rejects a duplicate email (case-insensitive)", async () => {
    await api().post("/api/auth/register").send(valid);
    const res = await api().post("/api/auth/register").send({ ...valid, email: "ASHA@test.dev" });
    expect(res.status).toBe(409);
  });
});

describe("POST /api/auth/login", () => {
  it("logs in with correct credentials and logs a login activity", async () => {
    const { user, password } = await createUser();
    const res = await api().post("/api/auth/login").send({ email: user.email, password });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user._id).toBe(String(user._id));
    expect(await Activity.countDocuments({ user: user._id, activityType: "login" })).toBe(1);
  });

  it("rejects a wrong password with a generic message", async () => {
    const { user } = await createUser();
    const res = await api().post("/api/auth/login").send({ email: user.email, password: "nope" });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid email or password");
  });

  it("rejects an unknown email with the same generic message", async () => {
    const res = await api().post("/api/auth/login").send({ email: "ghost@test.dev", password: "whatever" });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid email or password");
  });

  it("returns 400 when fields are missing", async () => {
    const res = await api().post("/api/auth/login").send({});
    expect(res.status).toBe(400);
  });

  it("returns 403 for a deactivated account", async () => {
    const { user, password } = await createUser({ isActive: false });
    const res = await api().post("/api/auth/login").send({ email: user.email, password });
    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Account is deactivated");
  });
});

describe("GET /api/auth/me", () => {
  it("returns the current user", async () => {
    const { user, auth } = await loginAs("admin");
    const res = await api().get("/api/auth/me").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ _id: String(user._id), email: user.email, role: "admin" });
  });

  it("returns 401 without a token", async () => {
    const res = await api().get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("returns 401 with a bad token", async () => {
    const res = await api().get("/api/auth/me").set({ Authorization: "Bearer garbage" });
    expect(res.status).toBe(401);
  });

  it("returns 401 once the user is deactivated", async () => {
    const { user, auth } = await loginAs("student");
    user.isActive = false;
    await user.save();
    const res = await api().get("/api/auth/me").set(auth);
    expect(res.status).toBe(401);
  });
});

describe("POST /api/auth/forgot-password", () => {
  it("always returns 200 with the demo message", async () => {
    for (const email of ["ghost@test.dev", undefined]) {
      const res = await api().post("/api/auth/forgot-password").send({ email });
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        success: true,
        data: null,
        message: "If an account exists, reset instructions would be sent. (Demo — no email is sent.)",
      });
    }
  });
});

describe("unknown routes", () => {
  it("return 404 JSON", async () => {
    const res = await api().get("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it("removed employer routes are gone", async () => {
    const { auth } = await loginAs("student");
    // /api/jobs is back in v2 as read-only sample listings (see jobs.test.js)
    for (const path of ["/api/applications", "/api/employer-dashboard", "/api/jobs/applications"]) {
      const res = await api().get(path).set(auth);
      expect(res.status).toBe(404);
    }
  });
});

describe("malformed JSON", () => {
  it("returns 400", async () => {
    const res = await api().post("/api/auth/login").set("Content-Type", "application/json").send("{bad json");
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
