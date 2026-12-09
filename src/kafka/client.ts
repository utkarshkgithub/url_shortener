import { Kafka, logLevel, type Consumer, type Producer } from "kafkajs";
import env from "../lib/env.js";
import { logger } from "../lib/logger.js";

const toPinoLogCreator = () => {
  return ({
    level,
    log,
  }: {
    namespace: string;
    level: logLevel;
    label: string;
    log: { message: string; [key: string]: unknown };
  }) => {
    const { message, ...extra } = log;
    switch (level) {
      case logLevel.ERROR:
      case logLevel.NOTHING:
        logger.error(extra, message);
        break;
      case logLevel.WARN:
        logger.warn(extra, message);
        break;
      case logLevel.INFO:
        logger.info(extra, message);
        break;
      case logLevel.DEBUG:
        logger.debug(extra, message);
        break;
    }
  };
};

let kafkaClient: Kafka | null = null;
let producer: Producer | null = null;
let connected = false;

export function isKafkaEnabled(): boolean {
  return env.KAFKA_BROKERS.length > 0;
}

function getOrCreateKafka(): Kafka | null {
  if (!isKafkaEnabled()) return null;
  if (!kafkaClient) {
    kafkaClient = new Kafka({
      clientId: env.KAFKA_CLIENT_ID,
      brokers: env.KAFKA_BROKERS,
      logLevel: env.NODE_ENV === "production" ? logLevel.WARN : logLevel.INFO,
      logCreator: toPinoLogCreator,
      connectionTimeout: 3000,
      requestTimeout: 5000,
    });
  }
  return kafkaClient;
}

export async function initKafka(): Promise<void> {
  const kafka = getOrCreateKafka();
  if (!kafka) {
    logger.info("Kafka disabled (KAFKA_BROKERS not configured)");
    return;
  }

  if (!producer) {
    producer = kafka.producer({
      allowAutoTopicCreation: true,
    });
    producer.on("producer.connect", () => {
      connected = true;
      logger.info("Kafka producer connected");
    });
    producer.on("producer.disconnect", () => {
      connected = false;
      logger.warn("Kafka producer disconnected");
    });
  }

  if (!connected) {
    await producer.connect();
    connected = true;
  }
}

export async function closeKafka(): Promise<void> {
  if (producer && connected) {
    await producer.disconnect();
    connected = false;
  }
}

export function checkKafkaHealth(): boolean {
  return isKafkaEnabled() && connected;
}

export function getProducer(): Producer | null {
  return connected ? producer : null;
}

export function createConsumer(groupId: string): Consumer | null {
  const kafka = getOrCreateKafka();
  if (!kafka) return null;
  return kafka.consumer({ groupId });
}
