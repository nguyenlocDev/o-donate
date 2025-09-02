import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import ApiError from "../utils/apiErrors";
import { userModels } from "../models/userModels";
import { Iprofile } from "../interfaces/userInterface";
import apiResponse from "../core/response";
import { hashPassword } from "../utils/hash";
import { verifyPassword } from "../utils/hash";
import { donationModels } from "../models/donationModels";
import { msgError } from "../core/message";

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
  async followUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const actionType = req.query.action_type;
      const followingUserId = Number(req.query.user_id) || req.query.user_id;
      const currentUserId = req.user.id;
      // check user id following exits donation profiles
      const followingUser = await donationModels.findDonationByUserID([
        followingUserId,
      ]);
      if (followingUser) {
        if (Number(actionType) === 1) {
          // follow user
          await donationModels.followUsers([currentUserId, followingUserId]);
          return apiResponse.success(
            res,
            {
              followerId: currentUserId,
              followingId: followingUserId,
              is_following: true,
            },
            "User follow profile successfully"
          );
        } else if (Number(actionType) === 0) {
          await donationModels.unFollowUsers([currentUserId, followingUserId]);
          return apiResponse.success(
            res,
            {
              followerId: currentUserId,
              followingId: followingUserId,
              is_following: false,
            },
            "User unfollow profile successfully"
          );
        }
      }
      throw new Error(
        "Error user follow profile is not exist or not register donation profiles"
      );
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.BAD_REQUEST,
          error instanceof Error
            ? error.message
            : "Error user follow profile is not exist or not register donation profiles"
        )
      );
    }
  },
  async getFollowers(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.user;
      const result = await donationModels.getFollowers([id]);
      return apiResponse.success(res, result, "Get followers successfully");
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.OK,
          error instanceof Error ? error.message : msgError.fetchErr
        )
      );
    }
  },
  async getFollowing(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.user;
      const result = await donationModels.getFollowing([id]);
      return apiResponse.success(res, result, "Get following successfully");
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.OK,
          error instanceof Error ? error.message : msgError.fetchErr
        )
      );
    }
  },
};

export default userControllers;
