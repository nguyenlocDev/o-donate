import express, { NextFunction, Request, Response } from "express";
import { uploadControllers } from "../../controllers/uploadControllers";
import multer from "multer";
import { userMiddlewares } from "../../middlewares/userMiddlewares";
const upload = multer(); // default memory storage
const router = express.Router();

router.post(
  "/upload-images",
  userMiddlewares.checkAuthurization,
  upload.single("file"),
  uploadControllers.uploadImages
);

export default router;
