const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { fail } = require("../utils/response");

// Verifies the Bearer JWT and loads the (active) user onto req.user
const AuthMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return fail(res, 401, "Authentication token missing");
  }

  let decoded;
  try {
    decoded = jwt.verify(authHeader.split(" ")[1], process.env.JWT_SECRET);
  } catch {
    return fail(res, 401, "Invalid or expired token");
  }

  const user = await User.findById(decoded.id).catch(() => null);
  if (!user) return fail(res, 401, "User not found");
  if (user.isActive === false) return fail(res, 401, "Account is deactivated");

  req.user = user;
  req.role = user.role;
  next();
};

module.exports = AuthMiddleware;
