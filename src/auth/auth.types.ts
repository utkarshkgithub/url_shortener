import { z } from "zod";

export const loginUserSchema = z.object({
  email: z.email().max(254).toLowerCase(),
  password: z.string().min(8).max(72),
});

export const newUserSchema = loginUserSchema.extend({
  name: z.string().trim().min(1).max(100),
});

export const userDataSchema = z.object({
  userId: z.int(),
  name: z.string(),
  email: z.email().toLowerCase(),
})

export type NewUserType = z.infer<typeof newUserSchema>;
export type LoginUserType = z.infer<typeof loginUserSchema>;
export type UserDataType = z.infer<typeof userDataSchema>;
