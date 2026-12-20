import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { useAuth } from "./useAuth.js";

/**
 * Loads and mutates the signed-in user's document library.
 */
export function useDocuments() {
  const { token } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!token) return undefined;

    const controller = new AbortController();

    async function loadDocuments() {
      try {
        const data = await api.documents.list(token, controller.signal);
        if (controller.signal.aborted) return;
        setDocuments(Array.isArray(data?.documents) ? data.documents : []);
        setError(null);
      } catch (err) {
        if (controller.signal.aborted || err?.name === "AbortError") return;
        setError(err?.message || "Unable to load your documents.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDocuments();
    return () => controller.abort();
  }, [token, reloadKey]);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }, []);

  const addDocument = useCallback((document) => {
    if (!document?.id) return;
    setDocuments((previous) => [document, ...previous.filter((item) => item.id !== document.id)]);
  }, []);

  const removeDocument = useCallback(
    async (id) => {
      const data = await api.documents.remove(token, id);
      setDocuments((previous) => previous.filter((item) => item.id !== id));
      return data;
    },
    [token],
  );

  return { documents, loading, error, refresh, addDocument, removeDocument };
}
