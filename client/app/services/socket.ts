import { io } from "socket.io-client";

export const socket = io(`${process.env.NEXT_PUBLIC_API_URL}`, {
  withCredentials: true,
  autoConnect: true,
});

socket.on("connect", () => {
    console.log("SOCKET CONNECTED:", socket.id);
});

socket.on("connect_error", (error) => {
    console.error("SOCKET CONNECTION ERROR:", error);
});

socket.on("disconnect", (reason) => {
    console.log("SOCKET DISCONNECTED:", reason);
});