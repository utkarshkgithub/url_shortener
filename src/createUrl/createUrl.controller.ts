import type { Request, Response } from "express";
import { createHash } from "./createUrl.service.js";
import { createUrlSchema } from "./url.type.js";
import type { UserDataType } from "../auth/auth.types.js";
import { logger } from "../lib/logger.js";
import { urlCache } from "../redis/cache.js";

export async function createUrl(req: Request, res: Response) {
  const url: string | undefined = req.body?.url;
  const user: UserDataType = req.user;
  const { url: parsedUrl } = createUrlSchema.parse({ url });

  const encodedUrl = await createHash(parsedUrl,user);
  void urlCache
    .set(encodedUrl, parsedUrl)
    .catch(() => logger.warn("createUrl.controller: URL cache write failed"));
  return res.json({ url: encodedUrl });
}
