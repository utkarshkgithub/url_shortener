import env from "./env.js";
import { AppError } from "../middleware/error.middleware.js";

const ALPHABETS = env.ALPHABETS;
const BASE = ALPHABETS.length;
const MIN_LENGTH = 3;
const MAX_LENGTH = 6;
const MAX_INDEX = 2_147_483_647;

const decodeMap = new Map<string, number>();
for (let i = 0; i < BASE; i++) {
  decodeMap.set(ALPHABETS.charAt(i), i);
}

export function encodeShortCode(index: number): string {
  let num = index;
  let encoded = "";
  while (num > 0) {
    encoded = ALPHABETS.charAt(num % BASE) + encoded;
    num = Math.floor(num / BASE);
  }
  return encoded.padStart(MIN_LENGTH, ALPHABETS.charAt(0));
}

export function decodeShortCode(code: string): number {
  if (code.length > MAX_LENGTH) {
    throw new AppError(404, "Not Found");
  }
  let index = 0;
  for (let i = 0; i < code.length; i++) {
    const val = decodeMap.get(code.charAt(i));
    if (val === undefined) {
      throw new AppError(400, "Invalid short url");
    }
    index = index * BASE + val;
  }
  if (index > MAX_INDEX) {
    throw new AppError(404, "Not Found");
  }
  return index;
}
