import type { CookieOptions, Request, Response } from "express";
import { loginUserSchema, newUserSchema } from "./auth.types.js";
import * as authService from "./auth.service.js";
import { generateSessionCode } from "../lib/generateSessionCode.js";
import { addToRedis, removeFromRedis } from "../redis/session.redis.js";
import { logger } from "../lib/logger.js";

const sessionCookie: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};

export async function signup(req: Request, res: Response) {
  const rawUser = req.body;
  const parsedUser = newUserSchema.parse(rawUser);
  const user = await authService.signup(parsedUser);
  const sessionCode = generateSessionCode();
  await addToRedis(sessionCode, JSON.stringify(user));
  return res.cookie("sessionId", sessionCode, sessionCookie).status(201).json(user);
}

export async function login(req: Request, res: Response) {
  const rawUser = req.body;
  const parsedUser = loginUserSchema.parse(rawUser);
  const user = await authService.login(parsedUser);
  const sessionCode = generateSessionCode();
  await addToRedis(sessionCode, JSON.stringify(user));
  return res.cookie("sessionId", sessionCode, sessionCookie).status(200).json(user);
}

export async function logout(req: Request, res: Response) {
  if (req.cookies?.sessionId) {
    try {
      await removeFromRedis(req.cookies.sessionId);
    } catch {
      logger.warn("auth.controller: session delete failed");
    }
  }
  return res.clearCookie("sessionId").status(200).json({ success: true });
}
