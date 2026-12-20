/**
 * Retries an async operation with exponential backoff. Intended for transient
 * failures in external providers such as object storage.
 */
export async function withRetry(operation, { retries = 2, baseDelayMs = 250 } = {}) {
  let attempt = 0;

  for (;;) {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= retries) throw error;
      const delayMs = baseDelayMs * 2 ** attempt;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      attempt += 1;
    }
  }
}
