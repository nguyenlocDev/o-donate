import express from "express";
import { authMiddlewares } from "../../middlewares/authMiddlewares";
import userControllers from "../../controllers/userControllers";
import { userMiddlewares } from "../../middlewares/userMiddlewares";

const router = express.Router();

router.get(
  "/profile",
  authMiddlewares.checkAuthurization,
  userControllers.getProfile
);
router.post(
  "/update-profile",
  authMiddlewares.checkAuthurization,
  userMiddlewares.profileValidator,
  userControllers.updateProfile
);

router.post(
  "/change-password",
  authMiddlewares.checkAuthurization,
  userMiddlewares.changePasswordValidator,
  userControllers.changePassword
);

router.post(
  "/donation-profiles",
  authMiddlewares.checkAuthurization,
  userControllers.donationProfiles
);

// folower and unfollow
router.post(
  "/follow",
  authMiddlewares.checkAuthurization,
  userControllers.followUsers
);

// get list follower
router.get(
  "/followers",
  authMiddlewares.checkAuthurization,
  userControllers.getFollowers
);

// get list following
router.get(
  "/following",
  authMiddlewares.checkAuthurization,
  userControllers.getFollowing
);

// add categories to profile

// remove categories from profile

// add donation_goals

// update donation_goals

// remove donation_goals

export default router;
