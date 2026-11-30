const express = require("express");
const { register, login, getMe, forgotPassword } = require("../controllers/AuthController");
const AuthMiddleware = require("../middleware/AuthMiddleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.get("/me", AuthMiddleware, getMe);

module.exports = router;
