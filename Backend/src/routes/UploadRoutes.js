const express = require("express");
const { uploadAvatar } = require("../controllers/ProfileController");
const AuthMiddleware = require("../middleware/AuthMiddleware");
const { avatarUpload } = require("../middleware/UploadMiddleware");

const router = express.Router();

router.post("/avatar", AuthMiddleware, avatarUpload.single("avatar"), uploadAvatar);

module.exports = router;
