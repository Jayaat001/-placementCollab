const express = require("express");
const c = require("../controllers/DSAController");
const AuthMiddleware = require("../middleware/AuthMiddleware");
const RoleMiddleware = require("../middleware/RoleMiddleware");

const router = express.Router();
const readers = RoleMiddleware("student", "admin");
const student = RoleMiddleware("student");

router.use(AuthMiddleware);
router.get("/topics", readers, c.listTopics);
router.get("/questions", readers, c.listQuestions);
router.get("/questions/:id", readers, c.getQuestion);
router.get("/questions/:id/code", student, c.listCode);
router.put("/questions/:id/code", student, c.saveCode);
router.delete("/questions/:id/code/:language", student, c.deleteCode);
router.get("/progress/summary", student, c.getSummary);
router.put("/progress/:questionId", student, c.updateProgress);

module.exports = router;
