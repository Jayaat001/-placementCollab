const fs = require("fs");
const path = require("path");
const User = require("../models/User");
const StudentProfile = require("../models/StudentProfile");
const { ok, fail } = require("../utils/response");
const { toUser } = require("../utils/helpers");
const { UPLOAD_DIR } = require("../config/paths");

const PROFILE_FIELDS = ["phone", "college", "degree", "linkedIn", "github", "about"];

const getOrCreateProfile = (userId) =>
  StudentProfile.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { user: userId } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  ).lean();

const shapeProfile = (profile, user) => ({
  _id: profile._id,
  user: toUser(user),
  phone: profile.phone || "",
  college: profile.college || "",
  degree: profile.degree || "",
  graduationYear: profile.graduationYear ?? null,
  skills: profile.skills || [],
  careerInterests: profile.careerInterests || [],
  linkedIn: profile.linkedIn || "",
  github: profile.github || "",
  about: profile.about || "",
  createdAt: profile.createdAt,
  updatedAt: profile.updatedAt,
});

// Accepts an array or a comma-separated string; trims and drops empties/duplicates
const toStringList = (value) => {
  const list = Array.isArray(value) ? value : String(value ?? "").split(",");
  return [...new Set(list.map((s) => String(s).trim()).filter(Boolean))];
};

// GET /api/profile/me
exports.getMyProfile = async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  return ok(res, shapeProfile(profile, req.user));
};

// PUT /api/profile/me (partial update)
exports.updateMyProfile = async (req, res) => {
  const body = req.body || {};
  const errors = {};
  const set = {};

  if (body.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim()) errors.name = "Name is required";
  }

  for (const f of PROFILE_FIELDS) {
    if (body[f] !== undefined) set[f] = body[f] === null ? "" : String(body[f]).trim();
  }

  if (set.phone && !/^[0-9+\- ]{7,15}$/.test(set.phone)) {
    errors.phone = "Phone must be 7–15 characters: digits, spaces, + or -";
  }

  if (body.graduationYear !== undefined) {
    const raw = body.graduationYear;
    if (raw === null || raw === "") set.graduationYear = null;
    else if (!/^\d{4}$/.test(String(raw).trim()) || Number(raw) < 1990 || Number(raw) > 2100) {
      errors.graduationYear = "Graduation year must be a 4-digit year between 1990 and 2100";
    } else set.graduationYear = Number(raw);
  }

  if (body.skills !== undefined) set.skills = toStringList(body.skills);
  if (body.careerInterests !== undefined) set.careerInterests = toStringList(body.careerInterests);

  if (Object.keys(errors).length) return fail(res, 400, "Validation failed", errors);

  let user = req.user;
  if (body.name !== undefined) {
    user = await User.findByIdAndUpdate(req.user._id, { name: body.name.trim() }, { returnDocument: "after" });
  }

  const profile = await StudentProfile.findOneAndUpdate(
    { user: req.user._id },
    { $set: set, $setOnInsert: { user: req.user._id } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, runValidators: true }
  ).lean();

  return ok(res, shapeProfile(profile, user), { message: "Profile updated" });
};

// POST /api/uploads/avatar
exports.uploadAvatar = async (req, res) => {
  if (!req.file) return fail(res, 400, "Please select an image", { avatar: "An image file is required" });

  const avatar = `/uploads/${req.file.filename}`;
  const previous = req.user.avatar;
  await User.updateOne({ _id: req.user._id }, { avatar });

  // Best-effort cleanup of the previous avatar file
  if (previous && previous.startsWith("/uploads/")) {
    const old = path.join(UPLOAD_DIR, path.basename(previous));
    fs.promises.unlink(old).catch(() => {});
  }

  return ok(res, { avatar }, { message: "Avatar uploaded" });
};
