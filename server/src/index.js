import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import { pool } from "./config/db.js";
import { socketHandler } from './sockets/socketHandler.js';
import authRoutes from "./routes/auth.routes.js";
import conversationRoutes from "./routes/converstation.routes.js";
import messageRoutes from './routes/message.routes.js';
import cookieParser from "cookie-parser";
import userRoutes from './routes/users.routes.js';
import stickerRoutes from "./routes/sticker.routes.js";
import uploadRoutes from './routes/upload.routes.js';

async function testDB() {
  try {
    const result = await pool.query("SELECT NOW()");
    console.log("DB connected:", result.rows[0]);
  } catch (err) {
    console.error("DB error:", err);
  }
}

testDB();

dotenv.config();

const port = process.env.PORT || 3002;

const app = express();

app.use(
    cors({
    origin: process.env.CLIENT_URL, 
    credentials: true
  })
);

app.use(express.json());

app.use(cookieParser());

//auth
app.use("/auth", authRoutes);

//conversations
app.use("/conversations", conversationRoutes);

//messages
app.use("/messages", messageRoutes);

app.use("/stickers", stickerRoutes);

app.use("/users", userRoutes);

//images
app.use("/upload", uploadRoutes);

app.get('/', (req, res) => {
  res.send('Messanger works')
});

app.get("/online-users", (req, res) => {
  res.json(Array.from(onlineUsers.keys()));
});

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
    origin: process.env.CLIENT_URL,
    methods: ["GET", "POST"],
    credentials: true,
  }
});

console.log("CLIENT_URL:", process.env.CLIENT_URL);

app.set("io", io);

socketHandler(io);

server.listen(port, () => {
  console.log(`Server running on ${port}`);
});