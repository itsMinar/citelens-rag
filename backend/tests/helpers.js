import { randomUUID } from "node:crypto";
import request from "supertest";
import { createApp } from "../src/app.js";

export const app = createApp();

export async function registerUser(password = "Password123!") {
  const email = `user-${randomUUID()}@example.com`;
  const response = await request(app).post("/api/auth/register").send({ email, password });

  if (response.status !== 201) {
    throw new Error(`Failed to register test user: ${response.status} ${response.text}`);
  }

  return {
    email,
    password,
    token: response.body.token,
    userId: response.body.user.id,
  };
}

export function auth(token) {
  return { Authorization: `Bearer ${token}` };
}
