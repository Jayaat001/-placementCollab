const express = require("express");
const c = require("../controllers/PlacementController");
const AuthMiddleware = require("../middleware/AuthMiddleware");
const RoleMiddleware = require("../middleware/RoleMiddleware");

const router = express.Router();
const student = RoleMiddleware("student");

router.use(AuthMiddleware);
router.get("/resources", RoleMiddleware("student", "user", "admin"), c.listResources);
router.get("/applications", student, c.listApplications);
router.post("/applications", student, c.createApplication);
router.patch("/applications/:id", student, c.updateApplication);
router.delete("/applications/:id", student, c.deleteApplication);
router.get("/updates", student, c.listUpdates);

module.exports = router;
