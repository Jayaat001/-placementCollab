const express = require("express");
const c = require("../controllers/BookmarkController");
const AuthMiddleware = require("../middleware/AuthMiddleware");
const RoleMiddleware = require("../middleware/RoleMiddleware");

const router = express.Router();

router.use(AuthMiddleware, RoleMiddleware("student", "user"));
router.get("/", c.listBookmarks);
router.post("/toggle", c.toggleBookmark);
router.delete("/:id", c.deleteBookmark);

module.exports = router;
