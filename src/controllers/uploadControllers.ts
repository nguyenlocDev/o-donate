import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import s3Client from "../configs/s3Client";
import { NextFunction, Request, Response } from "express";
import ApiError from "../utils/apiErrors";
import { StatusCodes } from "http-status-codes";
import apiResponse from "../core/response";
import { randomUUID } from "crypto";
import { convertFileToWebp } from "../utils/webpConvert";
import uploadModels from "../models/uploadModels";

export const uploadControllers = {
  async uploadImages(req: Request, res: Response, next: NextFunction) {
    try {
      const file = req.file as Express.Multer.File;
      const convertFile = await convertFileToWebp(file, 80);

      const createdAt = Date.now();
      const params = {
        Bucket: "images", // bucket bạn đã tạo
        Key:
          createdAt +
          "." +
          randomUUID() +
          "." +
          convertFile?.originalname.split(".").pop(), // tên file khi lưu
        Body: convertFile?.buffer, // nội dung file
        ContentType: convertFile?.mimetype, // loại file
      };
      const command = new PutObjectCommand(params);
      await s3Client.send(command);
      const result = {
        imageUrl: `${process.env.S3_ENDPOINT}images/${params.Key}`,
        createdAt,
        fileSize: params.Body?.length || 0, // kích thước file
        fileName: params.Key,
        fileType: params.ContentType,
        bucketName: params.Bucket,
      };
      return apiResponse.success(
        res,
        result,
        "File uploaded successfully",
        StatusCodes.OK
      );
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.INTERNAL_SERVER_ERROR,
          error instanceof Error ? error.message : "Error upload file to S3"
        )
      );
    }
  },
  async updateAvatar(req: Request, res: Response, next: NextFunction) {
    try {
      const file = req.file as Express.Multer.File;
      const convertFile = await convertFileToWebp(file);
      console.log(req.user);
      const { email } = req.user;
      const createdAt = Date.now();
      const params = {
        Bucket: "images", // bucket bạn đã tạo
        Key:
          "avatar/" +
          createdAt +
          "." +
          randomUUID() +
          "." +
          convertFile?.originalname.split(".").pop(), // tên file khi lưu
        Body: convertFile?.buffer, // nội dung file
        ContentType: convertFile?.mimetype, // loại file
      };
      const command = new PutObjectCommand(params);
      await s3Client.send(command);
      await uploadModels.updateAvatar(
        `${process.env.S3_ENDPOINT}images/${params.Key}`,
        email
      );
      const result = {
        imageUrl: `${process.env.S3_ENDPOINT}images/${params.Key}`,
        fileType: params.ContentType,
        createdAt,
      };
      return apiResponse.success(
        res,
        result,
        "Avatar uploaded successfully",
        StatusCodes.OK
      );
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.BAD_REQUEST,
          error instanceof Error ? error.message : "upload avatar error"
        )
      );
    }
  },
};
