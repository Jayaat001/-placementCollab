const express = require("express");
const { getMyProfile, updateMyProfile } = require("../controllers/ProfileController");
const AuthMiddleware = require("../middleware/AuthMiddleware");

const router = express.Router();

router.use(AuthMiddleware);
router.get("/me", getMyProfile);
router.put("/me", updateMyProfile);

module.exports = router;
