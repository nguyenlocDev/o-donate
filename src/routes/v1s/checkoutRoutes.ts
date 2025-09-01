import express from "express";
import { checkoutControllers } from "../../controllers/checkoutControllers";
import { authMiddlewares } from "../../middlewares/authMiddlewares";

const router = express.Router();

router.post("/sepay", checkoutControllers.checkout);
router.post(
  "/qr-code",
  authMiddlewares.checkAuthurization,
  checkoutControllers.qrCode
);

export default router;
