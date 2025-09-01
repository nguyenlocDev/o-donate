import express from "express";

import { authControllers } from "../../controllers/authControllers";
import { authMiddlewares } from "../../middlewares/authMiddlewares";

const router = express.Router();

router.post(
  "/register",
  authMiddlewares.validateUserRegistration,
  authControllers.registerUser
);
router.get("/logout", authControllers.logoutUser);
router.post(
  "/login",
  authMiddlewares.validateUserLogin,
  authControllers.loginUser
);
router.post(
  "/forgot-password",
  authMiddlewares.validateForgotPassword,
  authControllers.forgotPassword
);
router.post("/send-otp", authControllers.sendOtp);
router.post("/send-otp-forgot", authControllers.sendOtpForgotPassword);
router.post("/verify-otp", authControllers.verificateOtp);
router.post("/resend-otp", authControllers.resendOtp);

export default router;
