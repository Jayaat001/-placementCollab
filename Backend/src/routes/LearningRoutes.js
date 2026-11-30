const express = require("express");
const c = require("../controllers/LearningController");
const AuthMiddleware = require("../middleware/AuthMiddleware");
const RoleMiddleware = require("../middleware/RoleMiddleware");

const router = express.Router();

router.use(AuthMiddleware, RoleMiddleware("student", "user", "admin"));
router.get("/paths", c.listPaths);
router.get("/paths/:slug", c.getPath);
router.put("/progress/:topicId", RoleMiddleware("student", "user"), c.updateProgress);

module.exports = router;
