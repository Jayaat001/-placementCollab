const express = require("express");
const c = require("../controllers/PracticeController");
const AuthMiddleware = require("../middleware/AuthMiddleware");
const RoleMiddleware = require("../middleware/RoleMiddleware");

const router = express.Router();
const readers = RoleMiddleware("student", "admin");
const student = RoleMiddleware("student");

router.use(AuthMiddleware);
router.get("/sets", readers, c.listSets);
router.get("/sets/:slug", readers, c.getSet);
router.post("/sets/:slug/attempts", student, c.submitAttempt);
router.get("/attempts", student, c.listAttempts);
router.get("/attempts/:id", student, c.getAttempt);
router.get("/summary", student, c.getSummary);

module.exports = router;
