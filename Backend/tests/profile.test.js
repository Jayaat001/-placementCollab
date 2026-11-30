const fs = require("fs");
const path = require("path");
const { api, loginAs } = require("./helpers");
const User = require("../src/models/User");
const StudentProfile = require("../src/models/StudentProfile");
const { UPLOAD_DIR } = require("../src/config/paths");

// 1x1 transparent PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

describe("GET /api/profile/me", () => {
  it.each(["student", "user", "admin"])("returns (and lazily creates) the profile for a %s", async (role) => {
    const { user, auth } = await loginAs(role);
    const res = await api().get("/api/profile/me").set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({ _id: String(user._id), role });
    expect(res.body.data).toMatchObject({ phone: "", college: "", skills: [], careerInterests: [], graduationYear: null });
    expect(await StudentProfile.countDocuments({ user: user._id })).toBe(1);
  });

  it("returns 401 without a token", async () => {
    expect((await api().get("/api/profile/me")).status).toBe(401);
  });
});

describe("PUT /api/profile/me", () => {
  it("updates profile fields and the name on User", async () => {
    const { user, auth } = await loginAs("student");
    const res = await api()
      .put("/api/profile/me")
      .set(auth)
      .send({
        name: "New Name",
        phone: "+91 98765-43210",
        college: "MITS",
        degree: "B.Tech",
        graduationYear: "2027",
        skills: ["React", " Node ", "React"],
        careerInterests: "Web, Data",
        linkedIn: "https://linkedin.com/in/x",
        github: "https://github.com/x",
        about: "Hi",
      });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      phone: "+91 98765-43210",
      college: "MITS",
      graduationYear: 2027,
      skills: ["React", "Node"],
      careerInterests: ["Web", "Data"],
      user: { name: "New Name" },
    });
    expect((await User.findById(user._id)).name).toBe("New Name");
  });

  it("is a partial update (untouched fields are kept)", async () => {
    const { auth } = await loginAs("user");
    await api().put("/api/profile/me").set(auth).send({ college: "MITS" });
    const res = await api().put("/api/profile/me").set(auth).send({ about: "Hello" });
    expect(res.body.data).toMatchObject({ college: "MITS", about: "Hello" });
  });

  it("returns 400 with field errors for invalid values", async () => {
    const { auth } = await loginAs("student");
    const res = await api().put("/api/profile/me").set(auth).send({ name: "  ", graduationYear: 1800, phone: "abc" });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.errors).sort()).toEqual(["graduationYear", "name", "phone"]);
  });

  it.each([["12345"], ["2101"], ["20a5"]])("rejects graduationYear %s", async (year) => {
    const { auth } = await loginAs("student");
    const res = await api().put("/api/profile/me").set(auth).send({ graduationYear: year });
    expect(res.status).toBe(400);
  });

  it("rejects a phone that is too short", async () => {
    const { auth } = await loginAs("student");
    const res = await api().put("/api/profile/me").set(auth).send({ phone: "12345" });
    expect(res.status).toBe(400);
    expect(res.body.errors.phone).toBeDefined();
  });

  it("returns 401 without a token", async () => {
    expect((await api().put("/api/profile/me").send({ name: "x" })).status).toBe(401);
  });
});

describe("POST /api/uploads/avatar", () => {
  const created = [];
  afterAll(() => {
    for (const f of created) fs.rmSync(path.join(UPLOAD_DIR, path.basename(f)), { force: true });
  });

  it("uploads an image, saves it on User.avatar and serves it statically", async () => {
    const { user, auth } = await loginAs("user");
    const res = await api().post("/api/uploads/avatar").set(auth).attach("avatar", PNG, { filename: "me.png", contentType: "image/png" });
    expect(res.status).toBe(200);
    expect(res.body.data.avatar).toMatch(/^\/uploads\/.+\.png$/);
    created.push(res.body.data.avatar);

    expect((await User.findById(user._id)).avatar).toBe(res.body.data.avatar);
    expect(fs.existsSync(path.join(UPLOAD_DIR, path.basename(res.body.data.avatar)))).toBe(true);

    const file = await api().get(res.body.data.avatar);
    expect(file.status).toBe(200);

    const me = await api().get("/api/auth/me").set(auth);
    expect(me.body.data.avatar).toBe(res.body.data.avatar);
  });

  it("rejects a non-image file with 400", async () => {
    const { auth } = await loginAs("student");
    const res = await api().post("/api/uploads/avatar").set(auth).attach("avatar", Buffer.from("hello"), { filename: "x.txt", contentType: "text/plain" });
    expect(res.status).toBe(400);
  });

  it("rejects a file over 5 MB with 400", async () => {
    const { auth } = await loginAs("student");
    const big = Buffer.alloc(5 * 1024 * 1024 + 10, 0);
    const res = await api().post("/api/uploads/avatar").set(auth).attach("avatar", big, { filename: "big.png", contentType: "image/png" });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/too large/i);
  });

  it("returns 400 when no file is sent", async () => {
    const { auth } = await loginAs("student");
    const res = await api().post("/api/uploads/avatar").set(auth);
    expect(res.status).toBe(400);
  });

  it("returns 401 without a token", async () => {
    const res = await api().post("/api/uploads/avatar").attach("avatar", PNG, { filename: "me.png", contentType: "image/png" });
    expect(res.status).toBe(401);
  });
});
