import { Server, Socket } from "socket.io";

export function registerCheckoutHandler(io: Server, socket: Socket) {
  socket.on("join_checkout_room", (codePayments: string) => {
    console.log(`checkout_${codePayments}`);
    socket.join(`checkout_${codePayments}`);
    console.log(`🔑 User ${codePayments} joined checkout room`);
  });
}
