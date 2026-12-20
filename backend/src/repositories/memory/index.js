import { memoryUserRepository } from "./user.repository.js";
import { memoryDocumentRepository } from "./document.repository.js";
import { memoryChunkRepository } from "./chunk.repository.js";

export function createMemoryRepositories() {
  return {
    users: memoryUserRepository,
    documents: memoryDocumentRepository,
    chunks: memoryChunkRepository,
  };
}
