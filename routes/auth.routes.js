const express = require("express");

const router = express.Router();

const AuthController = require("../controller/auth.controller");

router.post("/signup", AuthController.signup);
router.post("/verify-otp", AuthController.verifyOTP);

module.exports = router;