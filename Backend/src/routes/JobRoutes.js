const express = require("express");
const c = require("../controllers/JobController");
const AuthMiddleware = require("../middleware/AuthMiddleware");
const RoleMiddleware = require("../middleware/RoleMiddleware");

const router = express.Router();

router.use(AuthMiddleware, RoleMiddleware("student", "user", "admin"));
router.get("/", c.listJobs);
router.get("/filters", c.getFilters);
router.get("/:id", c.getJob);

module.exports = router;
