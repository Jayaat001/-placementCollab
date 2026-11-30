const express = require("express");
const c = require("../controllers/DashboardController");
const AuthMiddleware = require("../middleware/AuthMiddleware");
const RoleMiddleware = require("../middleware/RoleMiddleware");

const router = express.Router();

router.use(AuthMiddleware);
router.get("/student", RoleMiddleware("student"), c.studentDashboard);
router.get("/user", RoleMiddleware("user"), c.userDashboard);

module.exports = router;
