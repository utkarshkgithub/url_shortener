import type { Request, Response } from "express";
import { decodeHash } from "./decodeUrl.service.js";
import { logger } from "../lib/logger.js";
import { urlCache } from "../redis/cache.js";

export async function decodeUrl(
  req: Request<{ shortCode: string }>,
  res: Response,
) {
  const url: string = req.params.shortCode;

  //TODO: put the request header in the kafka

  let decodeUrl: string | null | undefined;
  try {
    decodeUrl = await urlCache.get(url);
  } catch {
    logger.warn("decodeUrl.controller: URL cache read failed");
    decodeUrl = null;
  }

  if (!decodeUrl) {
    decodeUrl = await decodeHash(url);
    try {
      await urlCache.set(url, decodeUrl);
    } catch {
      logger.warn("decodeUrl.controller: URL cache write failed");
    }
  }

  logger.info({ url, decodeUrl });
  return res.redirect(301, decodeUrl);
}
