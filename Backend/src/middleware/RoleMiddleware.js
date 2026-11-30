const { fail } = require("../utils/response");

// Usage: RoleMiddleware("student", "admin")
const RoleMiddleware = (...allowedRoles) => (req, res, next) => {
  if (!req.user) return fail(res, 401, "Please login first");
  if (!allowedRoles.includes(req.user.role)) {
    return fail(res, 403, "You are not authorized to access this resource");
  }
  next();
};

module.exports = RoleMiddleware;
