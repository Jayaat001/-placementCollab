const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { ok, fail } = require("../utils/response");
const { toUser } = require("../utils/helpers");
const { isValidEmail, isValidPassword } = require("../utils/validators");
const { logActivity } = require("../utils/activity");

const SELF_REGISTER_ROLES = ["student", "user"];

const generateToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" });

// POST /api/auth/register
exports.register = async (req, res) => {
  const { name, email, password, role } = req.body || {};

  const errors = {};
  if (!name || !String(name).trim()) errors.name = "Name is required";
  if (!email || !String(email).trim()) errors.email = "Email is required";
  else if (!isValidEmail(String(email).trim())) errors.email = "Enter a valid email address";
  if (!isValidPassword(password)) errors.password = "Password must be at least 6 characters";
  if (role !== undefined && !SELF_REGISTER_ROLES.includes(role)) errors.role = "Role must be student or user";
  if (Object.keys(errors).length) {
    return fail(res, 400, errors.role ? "Invalid role. Allowed: student, user" : "Please fill all required fields", errors);
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  if (await User.exists({ email: normalizedEmail })) {
    return fail(res, 409, "Email already registered", { email: "Email already registered" });
  }

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password: await bcrypt.hash(password, 10),
    role: role || "student",
  });
  await logActivity(user._id, "register", {});

  return ok(res, { token: generateToken(user), user: toUser(user) }, { status: 201, message: "Registration successful" });
};

// POST /api/auth/login
exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return fail(res, 400, "Email and password are required", {
      ...(email ? {} : { email: "Email is required" }),
      ...(password ? {} : { password: "Password is required" }),
    });
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select("+password");
  if (!user || !(await bcrypt.compare(String(password), user.password))) {
    return fail(res, 401, "Invalid email or password");
  }
  if (user.isActive === false) return fail(res, 403, "Account is deactivated");

  await logActivity(user._id, "login", {});
  return ok(res, { token: generateToken(user), user: toUser(user) }, { message: "Login successful" });
};

// GET /api/auth/me
exports.getMe = async (req, res) => ok(res, toUser(req.user));

// POST /api/auth/forgot-password (demo only, never sends anything)
exports.forgotPassword = async (req, res) =>
  ok(res, null, { message: "If an account exists, reset instructions would be sent. (Demo — no email is sent.)" });

exports.generateToken = generateToken;
