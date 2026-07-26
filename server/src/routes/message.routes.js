import express from "express";
import {
  sendMessage,
  getMessages,
  addReaction,
  removeReaction
} from "../controllers/message.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/", authMiddleware, sendMessage);

router.get("/:conversationId", authMiddleware, getMessages);

router.post("/:id/reactions", authMiddleware, addReaction);

router.delete("/:id/reactions", authMiddleware, removeReaction);

export default router;