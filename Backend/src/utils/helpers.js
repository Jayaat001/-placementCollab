const mongoose = require("mongoose");
const { ApiError } = require("./response");

const isValidId = (id) => typeof id === "string" && mongoose.Types.ObjectId.isValid(id) && /^[a-f\d]{24}$/i.test(id);

// Throws 400 with a field error if the value is not an ObjectId
const requireId = (value, field) => {
  if (!isValidId(String(value ?? ""))) {
    throw new ApiError(400, `Invalid ${field}`, { [field]: `A valid ${field} is required` });
  }
  return String(value);
};

// For :id path params -> a malformed id is simply "not found"
const idOr404 = (value, what = "Resource") => {
  if (!isValidId(String(value ?? ""))) throw new ApiError(404, `${what} not found`);
  return String(value);
};

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const searchRegex = (q) => new RegExp(escapeRegex(String(q).trim()), "i");

const slugify = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/\+/g, "p")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const DIFFICULTIES = ["Easy", "Medium", "Hard"];

const pct = (part, total) => (total > 0 ? (part / total) * 100 : 0);

// Shapes a User document into the public contract shape
const toUser = (u) =>
  u && {
    _id: u._id,
    name: u.name,
    email: u.email,
    role: u.role,
    avatar: u.avatar || "",
    isActive: u.isActive !== false,
    createdAt: u.createdAt,
  };

module.exports = { isValidId, requireId, idOr404, escapeRegex, searchRegex, slugify, DIFFICULTIES, pct, toUser };
