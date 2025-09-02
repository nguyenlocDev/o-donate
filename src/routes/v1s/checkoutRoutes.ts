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

// get payment list

// get transactions list

// update status transactions

// update coins token transactions

// cancel transactions after 10 minutes
export default router;
