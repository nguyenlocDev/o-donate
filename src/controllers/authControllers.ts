import { Request, NextFunction, Response } from "express";
import apiResponse from "../core/response";
import { StatusCodes } from "http-status-codes";
import ApiError from "../utils/apiErrors";
import { userModels } from "../models/userModels";
import { generateAccessToken, generateRefreshToken } from "../utils/jwt";
import { hashPassword, verifyPassword } from "../utils/hash";
import { otpEmailTemplate, sendMail } from "../configs/smtp";
import { resetOtp, storeOtp, verifyOtp } from "../service/otpService";
import { checkOtpAttempts, resetOtpAttempts } from "../service/otpRateLimit";

export const authControllers = {
  registerUser: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password, username } = req.body;
      //check email exists
      const emailExists = await userModels.findUserByEmail(email);
      if (emailExists) {
        return next(
          new ApiError(
            StatusCodes.CONFLICT,
            "Email already exists. Please use a different email."
          )
        );
      }
      //check otp verification
      const ip = req.ip;
      // Kiểm tra rate limit theo IP
      const rate = await checkOtpAttempts(ip as string);
      if (!rate.allowed) {
        return next(
          new ApiError(
            StatusCodes.TOO_MANY_REQUESTS,
            `Too many OTP requests from this IP. Please try again later.`
          )
        );
      }
      const result = await verifyOtp(email, req.body.otp);
      if (!result.ok) {
        return next(
          new ApiError(StatusCodes.BAD_REQUEST, result.reason || "Invalid OTP")
        );
      }
      await resetOtpAttempts(ip as string);
      //register user
      const { passwordHash, ...newUser } = await userModels.registerUser([
        username,
        email,
        await hashPassword(password),
      ]);
      //sign tokens
      const payload = {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        role: newUser.role,
        isVerified: newUser.isVerified,
        fullName: newUser.fullName,
        avatarUrl: newUser.avatarUrl,
        dateOfBirth: newUser.dateOfBirth,
        gender: newUser.gender,
        createdAt: newUser.createdAt,
        updatedAt: newUser.updatedAt,
      };
      const accessToken = generateAccessToken(payload);
      const refreshToken = generateRefreshToken(payload);
      //reset OTP
      await resetOtp(email);
      return apiResponse.success(
        res,
        { ...newUser, accessToken, refreshToken },
        "User registered successfully"
      );
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.BAD_REQUEST,
          error instanceof Error ? error.message : "User registration failed"
        )
      );
    }
  },
  sendOtp: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email } = req.body;
      const emailExists = await userModels.findUserByEmail(email);
      if (emailExists) {
        return next(
          new ApiError(
            StatusCodes.CONFLICT,
            "Email already exists. Please use a different email."
          )
        );
      }
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      await sendMail(email, "OTP Verification", otpEmailTemplate(otp));
      await storeOtp(email, otp);
      return apiResponse.success(
        res,
        {},
        "OTP sent successfully. Please check your email."
      );
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.BAD_REQUEST,
          error instanceof Error ? error.message : "Failed to send OTP"
        )
      );
    }
  },
  sendOtpForgotPassword: async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const { email } = req.body;
      const emailExists = await userModels.findUserByEmail(email);
      if (!emailExists) {
        return next(
          new ApiError(
            StatusCodes.CONFLICT,
            "Email does not exist. Please register first."
          )
        );
      }
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      await sendMail(email, "OTP Verification", otpEmailTemplate(otp));
      await storeOtp(email, otp);
      return apiResponse.success(
        res,
        {},
        "OTP sent successfully. Please check your email."
      );
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.BAD_REQUEST,
          error instanceof Error ? error.message : "Failed to send OTP"
        )
      );
    }
  },
  verificateOtp: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, otp } = req.body;
      const ip = req.ip;

      // Kiểm tra rate limit theo IP
      const rate = await checkOtpAttempts(ip as string);
      if (!rate.allowed) {
        return next(
          new ApiError(
            StatusCodes.TOO_MANY_REQUESTS,
            `Too many OTP requests from this IP. Please try again later.`
          )
        );
      }
      const result = await verifyOtp(email, otp);
      if (!result.ok) {
        throw new Error();
      }
      await resetOtpAttempts(ip as string);
      return apiResponse.success(res, {}, "OTP verified successfully");
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.BAD_REQUEST,
          "OTP verification failed. " + "Invalid OTP or email."
        )
      );
    }
  },
  resendOtp: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email } = req.body;
      const ip = req.ip;

      // Kiểm tra rate limit theo IP
      const rate = await checkOtpAttempts(ip as string);
      if (!rate.allowed) {
        return next(
          new ApiError(
            StatusCodes.TOO_MANY_REQUESTS,
            `Too many OTP requests from this IP. Please try again later.`
          )
        );
      }
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      await sendMail(email, "OTP Verification", otpEmailTemplate(otp));
      await storeOtp(email, otp);
      return apiResponse.success(
        res,
        {},
        "OTP resent successfully. Please check your email."
      );
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.BAD_REQUEST,
          error instanceof Error ? error.message : "Failed to resend OTP"
        )
      );
    }
  },
  loginUser: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body;
      const user = await userModels.findUserByEmail(email);
      if (!user) {
        return next(
          new ApiError(
            StatusCodes.UNAUTHORIZED,
            "Email or password is incorrect."
          )
        );
      }
      const isPasswordValid = await verifyPassword(password, user.passwordHash);
      if (!isPasswordValid) {
        return next(
          new ApiError(
            StatusCodes.UNAUTHORIZED,
            "Email or password is incorrect."
          )
        );
      }
      const { passwordHash, ...userWithoutPassword } = user;
      const payload = {
        id: userWithoutPassword.id,
        username: userWithoutPassword.username,
        email: userWithoutPassword.email,
        role: userWithoutPassword.role,
        isVerified: userWithoutPassword.isVerified,
        fullName: userWithoutPassword.fullName,
        avatarUrl: userWithoutPassword.avatarUrl,
        dateOfBirth: userWithoutPassword.dateOfBirth,
        gender: userWithoutPassword.gender,
        createdAt: userWithoutPassword.createdAt,
        updatedAt: userWithoutPassword.updatedAt,
      };
      const accessToken = generateAccessToken(payload);
      const refreshToken = generateRefreshToken(payload);
      return apiResponse.success(
        res,
        { ...userWithoutPassword, accessToken, refreshToken },
        "User logged in successfully"
      );
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.BAD_REQUEST,
          error instanceof Error ? error.message : "User login failed"
        )
      );
    }
  },
  logoutUser: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { userId } = req.body;
      // Logic to handle user logout, e.g., invalidate tokens
      // This is a placeholder as the actual implementation may vary
      return apiResponse.success(res, {}, "User logged out successfully");
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.BAD_REQUEST,
          error instanceof Error ? error.message : "User logout failed"
        )
      );
    }
  },
  forgotPassword: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password, passwordRep, otp } = req.body;
      const user = await userModels.findUserByEmail(email);
      if (!user) {
        return next(
          new ApiError(
            StatusCodes.NOT_FOUND,
            "User with this email does not exist."
          )
        );
      }
      //check otp verification
      const ip = req.ip;
      const rate = await checkOtpAttempts(ip as string);
      if (!rate.allowed) {
        return next(
          new ApiError(
            StatusCodes.TOO_MANY_REQUESTS,
            `Too many OTP requests from this IP. Please try again later.`
          )
        );
      }
      const result = await verifyOtp(email, otp);
      if (!result.ok) {
        return next(
          new ApiError(StatusCodes.BAD_REQUEST, result.reason || "Invalid OTP")
        );
      }
      await resetOtpAttempts(ip as string);
      //change password
      const passwordHash = await hashPassword(password);
      await userModels.changePassword([email, passwordHash]);
      //reset OTP
      await resetOtp(email);
      return apiResponse.success(res, {}, "Password changed successfully");
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.BAD_REQUEST,
          error instanceof Error ? error.message : "Forgot password failed"
        )
      );
    }
  },
};
