import jwt from "jsonwebtoken";
// import * as cookie from "cookie";
import { pool } from "../config/db.js";

const onlineUsers = new Map();

export function socketHandler(io) {
  io.on("connection", (socket) => {
    try {

    function getCookieValue(cookieHeader, name) {
      if (!cookieHeader) return null;

      const cookies = cookieHeader.split(";");

      for (const cookie of cookies) {
        const [key, value] = cookie.trim().split("=");

        if (key === name) {
          return decodeURIComponent(value);
        }
      }

      return null;
    }
// const cookies = parseCookies(socket.handshake.headers.cookie || "");
      const token = getCookieValue(
        socket.handshake.headers.cookie,
        "token"
      );

      if (!token) throw new Error("No token");

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const userId = decoded.userId;

      if (!onlineUsers.has(userId)) {
        onlineUsers.set(userId, new Set());
      }

      onlineUsers.get(userId).add(socket.id);

      socket.join(userId);

      console.log("User connected:", userId);

      io.emit("online_users", Array.from(onlineUsers.keys()));

      socket.on("join_conversation", (conversationId) => {
        console.log("JOIN ROOM", conversationId);
        socket.join(conversationId);
        console.log(socket.rooms);
      });

      socket.on("add_reaction", (message, userId, reaction) => {
        
      })

      socket.on("send_message", async ({ conversationId, message, sender }) => {

        const otherUsers = await pool.query(
          `SELECT user_id FROM conversation_members
           WHERE conversation_id = $1 AND user_id != $2`,
          [conversationId, sender]
        );

        io.to(conversationId).emit("receive_message", {
          conversationId,
          message,
        });

        for (const user of otherUsers.rows) {
          io.to(user.user_id).emit("message_notification", {
            conversationId,
            message,
            sender,
          });
        }
      });

      socket.on("mark_read", async ({ conversationId }) => {
        await pool.query(
          `
          INSERT INTO message_reads (message_id, user_id)
          SELECT m.id, $1
          FROM messages m
          WHERE m.conversation_id = $2
            AND m.sender_id != $1
            AND NOT EXISTS (
              SELECT 1 FROM message_reads r
              WHERE r.message_id = m.id
              AND r.user_id = $1
            )
        `,
          [userId, conversationId]
        );

        console.log("MARK READ RECEIVED", conversationId, userId);

        socket.to(conversationId).emit("messages_read", {
          conversationId,
          userId,
        });
      });

      socket.on("typing", (conversationId) => {
        socket.to(conversationId).emit("user_typing", {
          conversationId,
          id: userId,
          username: decoded.username,
        });
      });

      socket.on("stop_typing", (conversationId) => {
        socket.to(conversationId).emit("user_stop_typing", {conversationId, userId});
      });

      socket.on("disconnect", () => {
        const userSockets = onlineUsers.get(userId);

        if (userSockets) {
          userSockets.delete(socket.id);

          if (userSockets.size === 0) {
            onlineUsers.delete(userId);
          }
        }

        io.emit("online_users", Array.from(onlineUsers.keys()));
      });

    } catch (err) {
      console.log("Invalid token");
      socket.disconnect();
    }
  });
}