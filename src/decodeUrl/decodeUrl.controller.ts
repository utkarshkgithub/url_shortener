import type { Request, Response } from "express";
import { decodeHash } from "./decodeUrl.service.js";
import { logger } from "../lib/logger.js";
import { urlCache } from "../redis/cache.js";
import { publishRedirectEvent } from "../kafka/producer.js";

export async function decodeUrl(
  req: Request<{ shortCode: string }>,
  res: Response,
) {
  const url: string = req.params.shortCode;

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

  void publishRedirectEvent({
    shortCode: url,
    originalUrl: decodeUrl,
    headers: req.headers,
  });

  logger.info({ url, decodeUrl });
  return res.redirect(301, decodeUrl);
}
