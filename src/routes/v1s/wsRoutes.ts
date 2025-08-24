import { WebSocketServer, WebSocket } from "ws";

export function initWs(server: any) {
  const wss = new WebSocketServer({ server, path: "/ws/donate" });

  wss.on("connection", (ws: WebSocket) => {
    console.log("✅ Client connected to /ws/donate");

    ws.send(
      JSON.stringify({ type: "welcome", message: "Kết nối thành công!" })
    );

    // test gửi donate sau 3 giây
    setInterval(() => {
      ws.send(
        JSON.stringify({
          type: "donate",
          user: "nguyenloc",
          amount: 100000,
          message: "Ủng hộ streamer!",
        })
      );
    }, 3000);

    ws.on("message", (msg) => {
      console.log("📩 Message from client:", msg.toString());
    });
  });
}
