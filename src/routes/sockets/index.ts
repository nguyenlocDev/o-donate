import { Server } from "socket.io";
import http from "http";
import { registerCheckoutHandler } from "./checkout";

let io: Server;

export function initSocket(server: http.Server) {
  io = new Server(server, { cors: { origin: "*" } });

  io.on("connection", (socket) => {
    console.log("✅ Client connected:", socket.id);
    // Đăng ký từng nhóm chức năng
    registerCheckoutHandler(io, socket);
  });

  return io;
}

export { io };
