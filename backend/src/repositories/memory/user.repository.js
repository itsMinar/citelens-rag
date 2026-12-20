import { randomUUID } from "node:crypto";
import { memoryStore } from "./store.js";

const clone = (document) => (document ? { ...document } : null);

export const memoryUserRepository = {
  async findByEmail(email) {
    const id = memoryStore.usersByEmail.get(email);
    return clone(memoryStore.users.get(id));
  },

  async findById(id) {
    return clone(memoryStore.users.get(id));
  },

  async create({ email, passwordHash }) {
    if (memoryStore.usersByEmail.has(email)) {
      const error = new Error("Duplicate email");
      error.code = 11000;
      throw error;
    }

    const now = new Date();
    const user = {
      id: randomUUID(),
      email,
      passwordHash,
      createdAt: now,
      updatedAt: now,
    };

    memoryStore.users.set(user.id, user);
    memoryStore.usersByEmail.set(email, user.id);
    return clone(user);
  },
};
