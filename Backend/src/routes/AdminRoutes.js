const express = require("express");
const c = require("../controllers/AdminController");
const AuthMiddleware = require("../middleware/AuthMiddleware");
const RoleMiddleware = require("../middleware/RoleMiddleware");

const router = express.Router();

router.use(AuthMiddleware, RoleMiddleware("admin"));

router.get("/overview", c.overview);
router.get("/analytics", c.analytics);

router.get("/users", c.listUsers);
router.post("/users", c.createUser);
router.patch("/users/:id", c.updateUser);
router.delete("/users/:id", c.deleteUser);
router.get("/students", c.listStudents);

// Content CRUD: GET / (paginated), POST /, PUT /:id, DELETE /:id
const mountCrud = (base, crud) => {
  router.get(base, crud.list);
  router.post(base, crud.create);
  router.put(`${base}/:id`, crud.update);
  router.delete(`${base}/:id`, crud.remove);
};
mountCrud("/dsa/topics", c.dsaTopics);
mountCrud("/dsa/questions", c.dsaQuestions);
mountCrud("/interview/categories", c.interviewCategories);
mountCrud("/interview/questions", c.interviewQuestions);
mountCrud("/placement-resources", c.placementResources);
mountCrud("/learning/paths", c.learningPaths);
mountCrud("/learning/topics", c.learningTopics);
router.get("/jobs/:id/applicants", c.jobApplicants);
router.get("/applications", c.listApplications);
router.patch("/applications/:id", c.updateApplication);
mountCrud("/jobs", c.jobs);
mountCrud("/practice/sets", c.practiceSets);

module.exports = router;
