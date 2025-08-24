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
import userRoutes from "./routes/v1s/userRoutes";
import uploadRoutes from "./routes/v1s/uploadRoutes";
import testApi from "./routes/v1s/testApi";
import { initRedis } from "./configs/redisClient";
app.use("/api", userRoutes);
app.use("/api", testApi);
app.use("/api", uploadRoutes);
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
  const server = app.listen(PORT, () =>
    console.log("Server is running on " + process.env.HOST + ":" + PORT)
  );
  // Initialize WebSocket server
  const { initWs } = await import("./routes/v1s/wsRoutes");
  initWs(server);
  console.log("WebSocket server initialized on /ws/donate");
})();
