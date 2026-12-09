import z from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production"]),
  PORT: z.coerce.number().int(),
  ALPHABETS: z
    .string()
    .min(2)
    .refine((s) => new Set(s).size === s.length, "ALPHABETS must be unique"),
  DB_URL: z.url(),
  DB_SSL: z.stringbool().optional().default(false),
  REDIS_USERNAME: z.string(),
  REDIS_PASSWORD: z.string(),
  REDIS_HOST: z.string(),
  KAFKA_BROKERS: z.string().min(1).transform((s) => s.split(",")),
  KAFKA_CLIENT_ID: z.string().min(1).optional().default("url-shortener"),
  KAFKA_REDIRECT_TOPIC: z.string().min(1).optional().default("url.redirects"),
});

const env = envSchema.parse(process.env);
export default env;
