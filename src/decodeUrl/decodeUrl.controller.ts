import type { Request, Response } from "express";
import { decodeHash } from "./decodeUrl.service.js";
import { logger } from "../lib/logger.js";
import { addToRedis, fetchFromRedis } from "../redis/urlCache.redis.js";

export async function decodeUrl(
  req: Request<{ shortCode: string }>,
  res: Response,
) {
  const url: string = req.params.shortCode;

  //TODO: put the request header in the kafka

  let decodeUrl: string | null | undefined;
  try {
    decodeUrl = await fetchFromRedis(url);
  } catch {
    logger.warn("decodeUrl.controller: URL cache read failed");
    decodeUrl = null;
  }

  if (!decodeUrl) {
    decodeUrl = await decodeHash(url);
    if (typeof decodeUrl === "string") {
      try {
        await addToRedis(url, decodeUrl);
      } catch {
        logger.warn("decodeUrl.controller: URL cache write failed");
      }
    }
  }

  if (!decodeUrl) {
    return res.json({
      error: "requested url does not exist",
    });
  }
  logger.info({ url, decodeUrl });
  return res.redirect(301, decodeUrl);
}
