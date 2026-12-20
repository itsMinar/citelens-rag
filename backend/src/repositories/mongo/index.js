import { mongoUserRepository } from "./user.repository.js";
import { mongoDocumentRepository } from "./document.repository.js";
import { mongoChunkRepository } from "./chunk.repository.js";

export function createMongoRepositories() {
  return {
    users: mongoUserRepository,
    documents: mongoDocumentRepository,
    chunks: mongoChunkRepository,
  };
}
