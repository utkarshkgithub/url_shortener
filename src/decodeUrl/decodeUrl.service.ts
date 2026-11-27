import { eq } from "drizzle-orm";
import { db } from "../db/database.js";
import { urls } from "../db/schema.js";
import { AppError } from "../middleware/error.middleware.js";
import { logger } from "../lib/logger.js";
import { decodeShortCode } from "../lib/shortCode.js";

export async function decodeHash(url: string): Promise<string | undefined> {
  const decodedIndex = decodeShortCode(url);

  const [result] = await db
    .select({ originalUrl: urls.originalUrl })
    .from(urls)
    .where(eq(urls.codeId, decodedIndex))
    .limit(1);

  if (result === undefined) {
    logger.warn({ url, decodedIndex }, "Requested short url does not exist");
    throw new AppError(404, "Not Found");
  }
  return result.originalUrl;
}
