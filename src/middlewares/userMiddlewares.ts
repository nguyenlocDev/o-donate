import ApiError from "../utils/apiErrors";
import { Request, NextFunction, Response } from "express";
import { StatusCodes } from "http-status-codes";
import {
  forgotPasswordSchema,
  loginSchema,
  userSchema,
} from "../validators/userValidators";
import { formatZodFirstMessages } from "../utils/zodError";
import z, { ZodError } from "zod/index.cjs";
import { verifyToken } from "../utils/jwt";

export const userMiddlewares = {
  validateUserRegistration: (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      userSchema.parse(req.body);
      next();
    } catch (error: any) {
      next(
        new ApiError(StatusCodes.UNAUTHORIZED, formatZodFirstMessages(error))
      );
    }
  },
  validateUserLogin: (req: Request, res: Response, next: NextFunction) => {
    try {
      loginSchema.parse(req.body);
      next();
    } catch (error: any) {
      next(
        new ApiError(StatusCodes.UNAUTHORIZED, formatZodFirstMessages(error))
      );
    }
  },
  validateForgotPassword: (req: Request, res: Response, next: NextFunction) => {
    try {
      forgotPasswordSchema.parse(req.body);
      next();
    } catch (error: any) {
      next(
        new ApiError(StatusCodes.UNAUTHORIZED, formatZodFirstMessages(error))
      );
    }
  },
  checkAuthurization: (req: Request, res: Response, next: NextFunction) => {
    try {
      if (req.headers.authorization) {
        const token = req.headers.authorization.split(" ")[1];
        if (!token) {
          next(new ApiError(StatusCodes.UNAUTHORIZED, "No token provided"));
        }
        //verify token logic here
        const verifyResult = verifyToken(token);
        if (!verifyResult) {
          next(new ApiError(StatusCodes.UNAUTHORIZED, "Invalid token"));
        }
        req.cookies = {
          user: verifyResult,
        };
        next();
      } else {
        next(
          new ApiError(
            StatusCodes.UNAUTHORIZED,
            "Unauthorized access. Please log in to continue."
          )
        );
      }
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.UNAUTHORIZED,
          "Unauthorized access. Please log in to continue."
        )
      );
    }
  },
};
