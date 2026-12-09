import { createClient } from "@clickhouse/client";
import env from "../lib/env.js";
import { logger } from "../lib/logger.js";

export interface ClickEventRow {
  short_code: string;
  original_url: string;
  clicked_at: string;
  user_agent: string;
  referer: string;
  client_ip: string;
  headers: string;
}

export const clickhouseClient = createClient({
  url: env.CLICKHOUSE_URL,
  username: env.CLICKHOUSE_USER,
  password: env.CLICKHOUSE_PASSWORD,
  database: env.CLICKHOUSE_DB,
  request_timeout: 5000,
});

export async function initClickHouse(): Promise<void> {
  if (env.CLICKHOUSE_DB !== "default") {
    const bootstrapClient = createClient({
      url: env.CLICKHOUSE_URL,
      username: env.CLICKHOUSE_USER,
      password: env.CLICKHOUSE_PASSWORD,
      request_timeout: 5000,
    });
    try {
      await bootstrapClient.command({
        query: `CREATE DATABASE IF NOT EXISTS ${env.CLICKHOUSE_DB}`,
      });
    } finally {
      await bootstrapClient.close();
    }
  }

  const health = await clickhouseClient.ping();
  if (!health.success) {
    throw health.error;
  }

  await clickhouseClient.command({
    query: `
      CREATE TABLE IF NOT EXISTS url_clicks (
        short_code String,
        original_url String,
        clicked_at DateTime64(3, 'UTC'),
        user_agent String,
        referer String,
        client_ip String,
        headers String
      )
      ENGINE = MergeTree()
      PARTITION BY toYYYYMM(clicked_at)
      ORDER BY (short_code, clicked_at)
    `,
  });

  logger.info(
    { url: env.CLICKHOUSE_URL, database: env.CLICKHOUSE_DB },
    "ClickHouse initialized",
  );
}

export async function insertClickEvents(rows: ClickEventRow[]): Promise<void> {
  if (rows.length === 0) return;

  await clickhouseClient.insert({
    table: "url_clicks",
    values: rows,
    format: "JSONEachRow",
    clickhouse_settings: {
      date_time_input_format: "best_effort",
    },
  });
}

export async function closeClickHouse(): Promise<void> {
  await clickhouseClient.close();
}
