import compression from "compression";
import helmet from "helmet";
import express from "express";
import morgan from "morgan";
import ApiError from "./utils/apiErrors";
import { errorHandlingMiddleware } from "./middlewares/errorMiddlewares";

const app = express();

//add cors
import cors from "cors";
app.use(
  cors({
    origin: "*", // Thay đổi thành domain của bạn trong production
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

//use pakage
app.use(express.json());
app.use(morgan("dev"));
app.use(helmet());
app.use(compression());

const PORT = process.env.PORT || 3000;

//routes
import authRoutes from "./routes/v1s/authRoutes";
import uploadRoutes from "./routes/v1s/uploadRoutes";
import userRoutes from "./routes/v1s/userRoutes";
import checkoutRoutes from "./routes/v1s/checkoutRoutes";
import { initRedis } from "./configs/redisClient";
import http from "http";
import { initSocket } from "./routes/sockets/index";
const server = http.createServer(app);

app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/checkout", checkoutRoutes);
//socket.io

const io = initSocket(server);

//start-server

//error handler 404
app.use((req, res, next) => {
  const error = new ApiError(404, `Not Found - ${req.originalUrl}`);
  next(error); // đẩy vào errorHandlingMiddleware
});
//error handler
app.use(errorHandlingMiddleware);

(async () => {
  try {
    await initRedis(); // connect redis 1 lần khi khởi động
    console.log("\x1b[32mRedis connected successfully\x1b[0m");
  } catch (error) {
    console.error("\x1b[32mRedis conection failed:", error);
    process.exit(1); // Dừng ứng dụng nếu không kết nối được Redis
  }
  server.listen(PORT, () =>
    console.log("Server is running on " + process.env.HOST + ":" + PORT)
  );
})();
