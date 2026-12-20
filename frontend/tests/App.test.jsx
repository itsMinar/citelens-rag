import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../src/App.jsx";
import { api } from "../src/lib/api.js";

describe("App routing", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.history.pushState({}, "", "/");
  });

  it("redirects unauthenticated visitors from protected routes to the login page", async () => {
    window.history.pushState({}, "", "/documents");
    render(<App />);

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
  });

  it("redirects the root route to the login page when signed out", async () => {
    window.history.pushState({}, "", "/");
    render(<App />);

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
  });

  it("restores a stored session and renders the documents workspace", async () => {
    window.localStorage.setItem("token", "valid-token");
    const meSpy = vi
      .spyOn(api.auth, "me")
      .mockResolvedValue({ user: { id: "u1", email: "ada@example.com" } });
    vi.spyOn(api.documents, "list").mockResolvedValue({ documents: [] });

    window.history.pushState({}, "", "/documents");
    render(<App />);

    expect(await screen.findByRole("heading", { level: 1, name: "Documents" })).toBeInTheDocument();
    expect(await screen.findByText("No documents yet")).toBeInTheDocument();
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    const askLinks = screen.getAllByRole("link", { name: "Ask AI" });
    expect(askLinks.length).toBeGreaterThan(0);
    askLinks.forEach((link) => expect(link).toHaveAttribute("href", "/ask"));
    expect(meSpy).toHaveBeenCalledWith("valid-token", expect.any(AbortSignal));
  });

  it("clears an invalid stored session and returns to login", async () => {
    window.localStorage.setItem("token", "expired-token");
    vi.spyOn(api.auth, "me").mockRejectedValue(new Error("Invalid or expired token"));

    window.history.pushState({}, "", "/ask");
    render(<App />);

    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
    expect(window.localStorage.getItem("token")).toBeNull();
  });

  it("renders the not found page for unknown routes", async () => {
    window.history.pushState({}, "", "/does-not-exist");
    render(<App />);

    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /go to sign in/i })).toHaveAttribute("href", "/login");
  });
});
