import express, { NextFunction, Request, Response } from "express";
import apiResponse from "../../core/response";
import { StatusCodes } from "http-status-codes";
import ApiError from "../../utils/apiErrors";

const router = express.Router();

router.get("/test-api", (req: Request, res: Response, next: NextFunction) => {
  const result = {
    message: "success",
    ip: req.ip,
    headers: req.headers,
    body: req.body,
    method: req.method,
    path: req.path,
    url: req.url,
    cookies: req.cookies,
    query: req.query,
    params: req.params,
  };
  return apiResponse.success(res, result, "Success", StatusCodes.OK);
});

router.get("/test-error", (req: Request, res: Response, next: NextFunction) => {
  next(new ApiError(StatusCodes.BAD_REQUEST, "Error"));
});

export default router;
