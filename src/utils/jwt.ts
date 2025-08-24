import jwt from "jsonwebtoken";
import { UserInterface } from "../interfaces/userInterface";

const JWT_SECRET_KEY = process.env.JWT_SECRET_KEY;
const JWT_EXPIRATION = process.env.JWT_EXPIRATION;
const JWT_REFRESH_EXPIRATION = process.env.JWT_REFRESH_EXPIRATION;

export const generateAccessToken = (payload: UserInterface): string => {
  if (!JWT_SECRET_KEY) {
    throw new Error("JWT secret key is not defined in environment variables.");
  }
  return jwt.sign(payload, JWT_SECRET_KEY, {
    expiresIn: JWT_EXPIRATION as any,
  });
};

export const generateRefreshToken = (payload: UserInterface): string => {
  if (!JWT_SECRET_KEY) {
    throw new Error("JWT secret key is not defined in environment variables.");
  }
  return jwt.sign(payload, JWT_SECRET_KEY, {
    expiresIn: JWT_REFRESH_EXPIRATION as any,
  });
};

export const verifyToken = (token: string): UserInterface => {
  if (!JWT_SECRET_KEY) {
    throw new Error("JWT secret key is not defined in environment variables.");
  }
  try {
    return jwt.verify(token, JWT_SECRET_KEY) as UserInterface;
  } catch (error) {
    throw new Error("Invalid token");
  }
};
