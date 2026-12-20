import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../src/context/authContext.js";
import { useDocuments } from "../../src/hooks/useDocuments.js";
import { api } from "../../src/lib/api.js";

function wrapper({ children }) {
  return <AuthContext.Provider value={{ token: "test-token" }}>{children}</AuthContext.Provider>;
}

describe("useDocuments", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads the user's documents on mount", async () => {
    const listSpy = vi
      .spyOn(api.documents, "list")
      .mockResolvedValue({ documents: [{ id: "d1", filename: "a.pdf" }] });

    const { result } = renderHook(() => useDocuments(), { wrapper });
    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(listSpy).toHaveBeenCalledWith("test-token", expect.any(AbortSignal));
    expect(result.current.documents).toEqual([{ id: "d1", filename: "a.pdf" }]);
    expect(result.current.error).toBeNull();
  });

  it("surfaces load errors and recovers after a refresh", async () => {
    const listSpy = vi
      .spyOn(api.documents, "list")
      .mockRejectedValueOnce(new Error("Unable to load your documents."))
      .mockResolvedValueOnce({ documents: [{ id: "d2", filename: "b.txt" }] });

    const { result } = renderHook(() => useDocuments(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("Unable to load your documents.");

    act(() => result.current.refresh());
    expect(result.current.loading).toBe(true);
    expect(result.current.error).toBeNull();

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(listSpy).toHaveBeenCalledTimes(2);
    expect(result.current.documents).toEqual([{ id: "d2", filename: "b.txt" }]);
  });

  it("prepends uploaded documents, deduplicates them, and removes deleted ones", async () => {
    vi.spyOn(api.documents, "list").mockResolvedValue({
      documents: [{ id: "d1", filename: "a.pdf" }],
    });
    const removeSpy = vi
      .spyOn(api.documents, "remove")
      .mockResolvedValue({ message: "Document deleted successfully" });

    const { result } = renderHook(() => useDocuments(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() => result.current.addDocument({ id: "d2", filename: "b.pdf" }));
    expect(result.current.documents.map((item) => item.id)).toEqual(["d2", "d1"]);

    act(() => result.current.addDocument({ id: "d2", filename: "b.pdf" }));
    expect(result.current.documents.map((item) => item.id)).toEqual(["d2", "d1"]);

    await act(async () => {
      await result.current.removeDocument("d1");
    });

    expect(removeSpy).toHaveBeenCalledWith("test-token", "d1");
    expect(result.current.documents.map((item) => item.id)).toEqual(["d2"]);
  });
});
