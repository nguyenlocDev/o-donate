import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import ApiError from "../utils/apiErrors";
import { formatZodFirstMessages } from "../utils/zodError";
import {
  changePasswordSchema,
  updateProfileSchema,
} from "../validators/userValidators";

export const userMiddlewares = {
  profileValidator: (req: Request, res: Response, next: NextFunction) => {
    try {
      updateProfileSchema.parse(req.body);
      if (Object.keys(req.body).length === 0) {
        next(
          new ApiError(StatusCodes.BAD_REQUEST, "No data provided to update")
        );
      }
      next();
    } catch (error: any) {
      next(
        new ApiError(StatusCodes.UNAUTHORIZED, formatZodFirstMessages(error))
      );
    }
  },
  changePasswordValidator: (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      changePasswordSchema.parse(req.body);
      if (Object.keys(req.body).length === 0) {
        next(
          new ApiError(StatusCodes.BAD_REQUEST, "No data provided to update")
        );
      }
      next();
    } catch (error: any) {
      next(
        new ApiError(StatusCodes.UNAUTHORIZED, formatZodFirstMessages(error))
      );
    }
  },
};
