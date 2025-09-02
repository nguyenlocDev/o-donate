import express, { NextFunction, Request, Response } from "express";
import { uploadControllers } from "../../controllers/uploadControllers";
import multer from "multer";
import { authMiddlewares } from "../../middlewares/authMiddlewares";
const upload = multer(); // default memory storage
const router = express.Router();

router.post(
  "/upload-images",
  authMiddlewares.checkAuthurization,
  upload.single("file"),
  uploadControllers.uploadImages
);
router.post(
  "/update-avatar",
  authMiddlewares.checkAuthurization,
  upload.single("file"),
  uploadControllers.updateAvatar
);

// upload models 3d files

// upload gif donate

// remove git donate files

// remove models 3d files

export default router;
