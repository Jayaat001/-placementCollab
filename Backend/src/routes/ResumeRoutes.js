const express = require("express");
const c = require("../controllers/ResumeController");
const AuthMiddleware = require("../middleware/AuthMiddleware");
const RoleMiddleware = require("../middleware/RoleMiddleware");

const router = express.Router();

router.use(AuthMiddleware, RoleMiddleware("student"));
router.get("/", c.listResumes);
router.post("/", c.createResume);
router.get("/:id", c.getResume);
router.put("/:id", c.updateResume);
router.delete("/:id", c.deleteResume);

module.exports = router;
