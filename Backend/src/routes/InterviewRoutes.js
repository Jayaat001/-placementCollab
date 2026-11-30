const express = require("express");
const c = require("../controllers/InterviewController");
const AuthMiddleware = require("../middleware/AuthMiddleware");
const RoleMiddleware = require("../middleware/RoleMiddleware");

const router = express.Router();
const readers = RoleMiddleware("student", "admin");
const student = RoleMiddleware("student");

router.use(AuthMiddleware);
router.get("/categories", readers, c.listCategories);
router.get("/questions", readers, c.listQuestions);
router.get("/progress/summary", student, c.getSummary);
router.put("/progress/:questionId", student, c.updateProgress);
router.get("/mock", student, c.getMock);

module.exports = router;
