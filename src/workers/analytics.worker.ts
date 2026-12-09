import {
  closeClickHouse,
  initClickHouse,
  insertClickEvents,
  type ClickEventRow,
} from "../clickhouse/client.js";
import { createConsumer } from "../kafka/client.js";
import type { RedirectEvent } from "../kafka/producer.js";
import env from "../lib/env.js";
import { logger } from "../lib/logger.js";

function parseRedirectEvent(raw: Buffer | null): RedirectEvent | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw.toString("utf8")) as RedirectEvent;
  } catch (err) {
    logger.warn(err, "analytics.worker: failed to parse redirect event");
    return null;
  }
}

function headerToString(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value.join(", ");
  return value ?? "";
}

function toClickEventRow(event: RedirectEvent): ClickEventRow {
  const forwardedFor = headerToString(event.headers["x-forwarded-for"]);
  const clientIp =
    forwardedFor.split(",")[0]?.trim() ||
    headerToString(event.headers["x-real-ip"]);

  return {
    short_code: event.shortCode,
    original_url: event.originalUrl,
    clicked_at: event.timestamp,
    user_agent: headerToString(event.headers["user-agent"]),
    referer: headerToString(event.headers["referer"]),
    client_ip: clientIp,
    headers: JSON.stringify(event.headers),
  };
}

async function startWorker() {
  const consumer = createConsumer(env.KAFKA_ANALYTICS_GROUP_ID);
  if (!consumer) {
    logger.error("Kafka is not configured; cannot start analytics worker");
    process.exit(1);
  }

  await initClickHouse();
  await consumer.connect();
  await consumer.subscribe({
    topic: env.KAFKA_REDIRECT_TOPIC,
    fromBeginning: false,
  });

  logger.info(
    {
      topic: env.KAFKA_REDIRECT_TOPIC,
      groupId: env.KAFKA_ANALYTICS_GROUP_ID,
    },
    "Analytics worker started",
  );

  await consumer.run({
    eachBatchAutoResolve: false,
    eachBatch: async ({
      batch,
      resolveOffset,
      heartbeat,
      isRunning,
      isStale,
    }) => {
      if (!isRunning() || isStale()) return;

      const rows: ClickEventRow[] = [];
      for (const message of batch.messages) {
        const event = parseRedirectEvent(message.value);
        if (event) {
          rows.push(toClickEventRow(event));
        }
      }

      if (rows.length > 0) {
        await insertClickEvents(rows);
        logger.debug(
          { count: rows.length, partition: batch.partition },
          "Inserted click events into ClickHouse",
        );
      }

      const lastMessage = batch.messages.at(-1);
      if (lastMessage) {
        resolveOffset(lastMessage.offset);
      }
      await heartbeat();
    },
  });

  let closing = false;
  const shutdown = async () => {
    if (closing) return;
    closing = true;
    logger.info("Shutting down analytics worker");
    await Promise.allSettled([consumer.disconnect(), closeClickHouse()]);
    process.exit(0);
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

startWorker().catch((err) => {
  logger.error(err, "Analytics worker failed");
  process.exit(1);
});
