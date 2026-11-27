import { eq } from "drizzle-orm";
import { db } from "../db/database.js";
import { urls } from "../db/schema.js";
import env from "../lib/env.js";
import { AppError } from "../middleware/error.middleware.js";
import { logger } from "../lib/logger.js";

// This is the custom encoding Scheme to '000011' -> 3rd index -> 'c'
const mpDecode: Map<string, number> = new Map();

const ALPHABETS = env.ALPHABETS;
const BASE = ALPHABETS.length;

for (let i = 0; i < BASE; i++) {
  mpDecode.set(ALPHABETS.charAt(i), i);
}

export async function decodeHash(url: string): Promise<string | undefined> {
  let decodedIndex = 0;

  for (let i = 0; i < url.length; i++) {
    const val = mpDecode.get(url.charAt(i));

    if (val === undefined) {
      throw new AppError(400, "Invalid short url");
    }
    decodedIndex *= BASE;
    decodedIndex += val;
  }

  if (url.length > 6 || decodedIndex > 2_147_483_647) {
    throw new AppError(404, "Not Found");
  }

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
