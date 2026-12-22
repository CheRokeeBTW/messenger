import jwt from "jsonwebtoken";
import { pool } from "../config/db.js";

export async function rateMyFoodAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authorization token missing",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );

    if (
      typeof payload !== "object" ||
      !payload.sub ||
      typeof payload.sub !== "string"
    ) {
      return res.status(401).json({
        message: "Invalid token payload",
      });
    }

    const response = await fetch(
      `${process.env.RATE_MY_FOOD_API_URL}/auth/me`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      return res.status(401).json({
        message: "Could not verify Rate My Food user",
      });
    }

    const profile = await response.json();

    if (profile.id !== payload.sub) {
      return res.status(401).json({
        message: "User identity mismatch",
      });
    }

    const existingUser = await pool.query(
      `SELECT id, username, rate_my_food_id
      FROM users
      WHERE rate_my_food_id = $1`,
      [profile.id]
    );

    let chatUser = existingUser.rows[0];

    if (!chatUser) {
      const usernameCheck = await pool.query(
        `SELECT id FROM users WHERE username = $1`,
        [profile.username]
      );

      const localUsername = usernameCheck.rows.length
        ? `${profile.username}_${profile.id.slice(0, 8)}`
        : profile.username;

      const result = await pool.query(
        `INSERT INTO users (username, rate_my_food_id)
        VALUES ($1, $2)
        RETURNING id, username, rate_my_food_id`,
        [localUsername, profile.id]
      );

      chatUser = result.rows[0];
    }

    req.rateMyFoodProfile = profile;
    req.user = {
      userId: chatUser.id,
      rateMyFoodId: profile.id,
      username: profile.username,
    };

    next();

  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.TokenExpiredError
    ) {
      return res.status(401).json({
        message: "Invalid or expired access token",
      });
    }

    console.error("Rate My Food authentication error:", error);

    return res.status(500).json({
      message: "Authentication service error",
    });
  }
}