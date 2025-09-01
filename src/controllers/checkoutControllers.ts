import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import ApiError from "../utils/apiErrors";
import apiResponse from "../core/response";
import { io } from "../routes/sockets";
import genTransactionID from "../utils/genTransactionID";
import { checkoutModels } from "../models/checkoutModels";
import { userModels } from "../models/userModels";
import { statusCheckout } from "../constants/constants";

export const checkoutControllers = {
  async checkout(req: Request, res: Response, next: NextFunction) {
    try {
      const data = req.body;
      //log webhook data payments to console
      console.log("Webhook:", data);
      const codePayments = data.content.match(/ODONATE\d+/)[0];
      //check code payments and api call to socket
      if (
        codePayments &&
        req.headers.authorization === "Apikey " + process.env.API_KEY_SEPAY
      ) {
        io.to(`checkout_${codePayments}`).emit("checkout_success", data);
        // update status checkout
        await checkoutModels.updateStatusDonation([
          statusCheckout.COMPLETED,
          codePayments,
        ]);
        return apiResponse.success(res, data, "Success");
      } else {
        next(new ApiError(StatusCodes.BAD_REQUEST, "Error checkout"));
      }
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.BAD_REQUEST,
          error instanceof Error ? error.message : "Error checkout"
        )
      );
    }
  },
  async qrCode(req: Request, res: Response, next: NextFunction) {
    try {
      const { id: UserId } = req.user;
      const { amount, recipientId, messageNote } = req.body;
      const checkrecipient = await userModels.findUserById(recipientId);
      if (!checkrecipient || UserId === recipientId)
        return next(
          new ApiError(StatusCodes.BAD_REQUEST, "Recipient not found or error")
        );
      const transactionId = genTransactionID();
      const resultCheckout = await checkoutModels.createCheckout([
        UserId,
        recipientId,
        amount,
        messageNote,
        transactionId,
        "bank",
      ]);
      const dataResult = {
        ...resultCheckout,
        transactionId,
        qrcode: `https://qr.sepay.vn/img?bank=MBBank&acc=0104820150904&template&amount=${amount}&des=${transactionId}`,
      };
      return apiResponse.success(res, dataResult, "Success");
    } catch (error) {
      next(
        new ApiError(
          StatusCodes.BAD_REQUEST,
          error instanceof Error ? error.message : "Error qrCode"
        )
      );
    }
  },
};
