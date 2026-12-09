import type { IncomingHttpHeaders } from "node:http";
import env from "../lib/env.js";
import { logger } from "../lib/logger.js";
import { getProducer } from "./client.js";

const SENSITIVE_HEADERS = new Set([
  "cookie",
  "authorization",
  "proxy-authorization",
]);

export interface RedirectEvent {
  shortCode: string;
  originalUrl: string;
  timestamp: string;
  headers: Record<string, string | string[] | undefined>;
}

function sanitizeHeaders(
  headers: IncomingHttpHeaders,
): Record<string, string | string[] | undefined> {
  const sanitized: Record<string, string | string[] | undefined> = {};
  for (const [key, value] of Object.entries(headers)) {
    if (!SENSITIVE_HEADERS.has(key.toLowerCase())) {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

export async function publishRedirectEvent(params: {
  shortCode: string;
  originalUrl: string;
  headers: IncomingHttpHeaders;
}): Promise<void> {
  const producer = getProducer();
  if (!producer) return;

  const event: RedirectEvent = {
    shortCode: params.shortCode,
    originalUrl: params.originalUrl,
    timestamp: new Date().toISOString(),
    headers: sanitizeHeaders(params.headers),
  };

  try {
    await producer.send({
      topic: env.KAFKA_REDIRECT_TOPIC,
      messages: [
        {
          key: params.shortCode,
          value: JSON.stringify(event),
        },
      ],
    });
  } catch (err) {
    logger.warn(err, "Failed to publish redirect event to Kafka");
  }
}
