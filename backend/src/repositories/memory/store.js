/**
 * Process-local storage used only for development and tests when DATABASE_URL
 * is not configured. It is intentionally simple and resettable.
 */
export const memoryStore = {
  users: new Map(),
  usersByEmail: new Map(),
  documents: new Map(),
  chunks: [],
};

export function resetMemoryStore() {
  memoryStore.users.clear();
  memoryStore.usersByEmail.clear();
  memoryStore.documents.clear();
  memoryStore.chunks = [];
}
