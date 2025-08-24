import express from "express";

import { userControllers } from "../../controllers/userControllers";
import { userMiddlewares } from "../../middlewares/userMiddlewares";

const router = express.Router();

router.post(
  "/register",
  userMiddlewares.validateUserRegistration,
  userControllers.registerUser
);
router.get("/logout", userControllers.logoutUser);
router.post(
  "/login",
  userMiddlewares.validateUserLogin,
  userControllers.loginUser
);
router.post(
  "/forgot-password",
  userMiddlewares.validateForgotPassword,
  userControllers.forgotPassword
);
router.post("/send-otp", userControllers.sendOtp);
router.post("/send-otp-forgot", userControllers.sendOtpForgotPassword);
router.post("/verify-otp", userControllers.verificateOtp);
router.post("/resend-otp", userControllers.resendOtp);

export default router;
