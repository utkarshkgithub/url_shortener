import { redisClient } from "./db.redis.js";
import { logger } from "../lib/logger.js";

export const SESSION_TTL = 7 * 24 * 60 * 60;
const URL_TTL = 6 * 60 * 60;

async function get(key: string) {
  try {
    return await redisClient.get(key);
  } catch (err) {
    logger.error(err, "redis get failed");
    throw err;
  }
}

async function set(key: string, value: string, ttl: number) {
  try {
    await redisClient.setEx(key, ttl, value);
  } catch (err) {
    logger.error(err, "redis set failed");
    throw err;
  }
}

async function del(key: string) {
  try {
    await redisClient.del(key);
  } catch (err) {
    logger.error(err, "redis del failed");
    throw err;
  }
}

export const sessionCache = {
  get: (key: string) => get(`session:${key}`),
  set: (key: string, value: string) => set(`session:${key}`, value, SESSION_TTL),
  del: (key: string) => del(`session:${key}`),
};

export const urlCache = {
  get: (key: string) => get(`urls:${key}`),
  set: (key: string, value: string) => set(`urls:${key}`, value, URL_TTL),
};
