import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app, auth, registerUser } from "./helpers.js";

const newEmail = () => `auth-${randomUUID()}@example.com`;

describe("authentication", () => {
  it("registers a user, hashes the password, and returns a token", async () => {
    const email = newEmail();
    const response = await request(app)
      .post("/api/auth/register")
      .send({ email, password: "Password123!" });

    expect(response.status).toBe(201);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toEqual({ id: expect.any(String), email });
    expect(response.body.user).not.toHaveProperty("password");
    expect(response.body.user).not.toHaveProperty("passwordHash");
  });

  it("normalizes email casing and whitespace", async () => {
    const email = newEmail();
    const register = await request(app)
      .post("/api/auth/register")
      .send({ email: `  ${email.toUpperCase()}  `, password: "Password123!" });

    expect(register.status).toBe(201);
    expect(register.body.user.email).toBe(email);

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: ` ${email.toUpperCase()} `, password: "Password123!" });

    expect(login.status).toBe(200);
    expect(login.body.token).toEqual(expect.any(String));
  });

  it("rejects duplicate registrations", async () => {
    const email = newEmail();
    const payload = { email, password: "Password123!" };

    const first = await request(app).post("/api/auth/register").send(payload);
    expect(first.status).toBe(201);

    const duplicate = await request(app).post("/api/auth/register").send(payload);
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.code).toBe("EMAIL_IN_USE");
  });

  it("validates registration input", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ email: "not-an-email", password: "short" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ERROR");
    expect(response.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "email" }),
        expect.objectContaining({ path: "password" }),
      ]),
    );
  });

  it("logs in with valid credentials and rejects invalid ones", async () => {
    const { email, password } = await registerUser();

    const success = await request(app).post("/api/auth/login").send({ email, password });
    expect(success.status).toBe(200);
    expect(success.body.token).toEqual(expect.any(String));

    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email, password: "WrongPassword123!" });
    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.code).toBe("INVALID_CREDENTIALS");

    const unknownUser = await request(app)
      .post("/api/auth/login")
      .send({ email: newEmail(), password });
    expect(unknownUser.status).toBe(401);
    expect(unknownUser.body.code).toBe("INVALID_CREDENTIALS");
  });

  it("protects the current-user endpoint", async () => {
    const { email, token } = await registerUser();

    const missing = await request(app).get("/api/auth/me");
    expect(missing.status).toBe(401);
    expect(missing.body.code).toBe("AUTH_REQUIRED");

    const invalid = await request(app).get("/api/auth/me").set(auth("not-a-real-token"));
    expect(invalid.status).toBe(401);
    expect(invalid.body.code).toBe("TOKEN_INVALID");

    const valid = await request(app).get("/api/auth/me").set(auth(token));
    expect(valid.status).toBe(200);
    expect(valid.body.user).toEqual({ id: expect.any(String), email });
  });

  it("returns a clear error for malformed JSON bodies", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email": "broken"');

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("INVALID_JSON");
  });
});
