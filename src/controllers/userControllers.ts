import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import ApiError from "../utils/apiErrors";
import { userModels } from "../models/userModels";
import { Iprofile } from "../interfaces/userInterface";
import apiResponse from "../core/response";
import { hashPassword } from "../utils/hash";
import { verifyPassword } from "../utils/hash";

const userControllers = {
  async getProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const userData = await userModels.findUserByEmail(req.user.email);
      const { passwordHash, ...user } = userData; // Exclude password
      const result: Iprofile = {
        ...user,
        channels: [],
        paymentServices: [],
        bankAccounts: [],
        donationProfiles: [],
        domainRegisters: [],
      };
      return apiResponse.success(res, result, "Get profile successfully");
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.BAD_REQUEST,
          error instanceof Error ? error.message : "Error get profile"
        )
      );
    }
  },
  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const { fullName, phone, bio, dateOfBirth, gender, socialLinks } =
        req.body;
      const result = await userModels.updateProfile([
        req.user.email,
        fullName,
        phone,
        bio,
        dateOfBirth,
        gender,
        socialLinks,
      ]);
      const { passwordHash, ...user } = result; // Exclude password
      return apiResponse.success(res, user, "Update profile successfully");
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.BAD_REQUEST,
          error instanceof Error ? error.message : "Error update profile"
        )
      );
    }
  },
  async changePassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { currentPassword, newPassword, newPasswordRep } = req.body;
      const userData = await userModels.findUserByEmail(req.user.email);
      const match = await verifyPassword(
        currentPassword,
        userData.passwordHash
      );
      if (!match) {
        return next(
          new ApiError(StatusCodes.BAD_REQUEST, "Current password is incorrect")
        );
      }
      const passwordHash: string = await hashPassword(newPassword);
      await userModels.changePassword([req.user.email, passwordHash]);
      return apiResponse.success(res, [], "Change password successfully");
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.BAD_REQUEST,
          error instanceof Error ? error.message : "Error change password"
        )
      );
    }
  },
  async donationProfiles(req: Request, res: Response, next: NextFunction) {
    try {
      console.log(req.user);
      const { id, fullName, username } = req.user;
      const result = await userModels.donationRegister([
        id,
        fullName,
        username,
      ]);
      return apiResponse.success(
        res,
        result,
        "Register donation profiles successfully"
      );
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.BAD_REQUEST,
          error instanceof Error
            ? error.message
            : "Error register donation profiles"
        )
      );
    }
  },
};

export default userControllers;
