import { JwtPayload } from "jsonwebtoken";

declare global {
  namespace Express {
    interface Request {
      user?: UserInterface | JwtPayload; // hoặc kiểu payload bạn decode ra
    }
  }
}
