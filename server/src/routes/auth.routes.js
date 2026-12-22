import express from "express";
import { register, login, getMe, logout } from "../controllers/auth.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { rateMyFoodAuth } from "../middleware/rateMyFoodAuth.middleware.js";

const router = express.Router();

router.post("/register", register);

router.post("/login", login);

router.post("/logout", logout)

router.get("/me", authMiddleware, getMe);

router.get("/rate-my-food/me", rateMyFoodAuth, (req, res) => {
  res.json({
    authenticated: true,
    user: req.user,
  });
});

export default router;