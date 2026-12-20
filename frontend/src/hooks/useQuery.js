import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../lib/api.js";
import { useAuth } from "./useAuth.js";

const INITIAL_STATE = {
  status: "idle",
  answer: "",
  sources: [],
  error: null,
  query: "",
  mode: "stream",
};

export function useQuery() {
  const { token } = useAuth();
  const [state, setState] = useState(INITIAL_STATE);
  const abortRef = useRef(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const ask = useCallback(
    async (query, mode = "stream") => {
      const trimmed = query.trim();
      if (!trimmed) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setState({
        status: "loading",
        answer: "",
        sources: [],
        error: null,
        query: trimmed,
        mode,
      });

      try {
        if (mode === "stream") {
          await api.queries.stream(token, trimmed, {
            signal: controller.signal,
            onEvent: (event) => {
              if (!event || typeof event !== "object") return;
              if (abortRef.current !== controller) return;

              if (event.type === "sources") {
                setState((prev) => ({
                  ...prev,
                  sources: Array.isArray(event.sources) ? event.sources : [],
                }));
              } else if (event.type === "token") {
                setState((prev) => ({ ...prev, answer: prev.answer + (event.content ?? "") }));
              } else if (event.type === "error") {
                setState((prev) => ({
                  ...prev,
                  status: "error",
                  error: event.error || "The answer stream failed.",
                }));
              } else if (event.type === "done") {
                setState((prev) =>
                  prev.status === "loading" ? { ...prev, status: "done" } : prev,
                );
              }
            },
          });

          setState((prev) => (prev.status === "loading" ? { ...prev, status: "done" } : prev));
        } else {
          const data = await api.queries.ask(token, trimmed, controller.signal);
          setState({
            status: "done",
            answer: data?.answer ?? "",
            sources: Array.isArray(data?.sources) ? data.sources : [],
            error: null,
            query: trimmed,
            mode,
          });
        }
      } catch (error) {
        if (abortRef.current !== controller) return;
        if (error?.name === "AbortError") {
          setState((prev) => ({ ...prev, status: "cancelled" }));
          return;
        }
        setState((prev) => ({
          ...prev,
          status: "error",
          error: error?.message || "Something went wrong. Please try again.",
        }));
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [token],
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return {
    ...state,
    isLoading: state.status === "loading",
    ask,
    cancel,
  };
}
