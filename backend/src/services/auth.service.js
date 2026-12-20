import bcrypt from "bcryptjs";
import { config } from "../config/env.js";
import { repositories } from "../repositories/index.js";
import { ApiError } from "../utils/ApiError.js";
import { signAccessToken } from "./token.service.js";

// Used to keep login timing similar whether or not the account exists.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("invalid-password-placeholder", config.bcryptRounds);

function toAuthResponse(user) {
  return {
    token: signAccessToken(user),
    user: { id: String(user.id), email: user.email },
  };
}

export async function registerUser({ email, password }) {
  const existingUser = await repositories.users.findByEmail(email);
  if (existingUser) {
    throw ApiError.conflict("An account with this email already exists", "EMAIL_IN_USE");
  }

  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  const user = await repositories.users.create({ email, passwordHash });
  return toAuthResponse(user);
}

export async function loginUser({ email, password }) {
  const user = await repositories.users.findByEmail(email);
  const passwordHash = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
  const passwordMatches = await bcrypt.compare(password, passwordHash);

  if (!user || !passwordMatches) {
    throw ApiError.unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
  }

  return toAuthResponse(user);
}
