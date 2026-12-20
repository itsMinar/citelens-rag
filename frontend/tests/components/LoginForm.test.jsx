import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { LoginForm } from "../../src/components/auth/LoginForm.jsx";
import { AuthContext } from "../../src/context/authContext.js";

function renderLoginForm({ login = vi.fn(), entry = "/login" } = {}) {
  render(
    <AuthContext.Provider
      value={{ login, token: null, user: null, initializing: false, isAuthenticated: false }}
    >
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/login" element={<LoginForm />} />
          <Route path="/documents" element={<p>Documents destination</p>} />
          <Route path="/ask" element={<p>Ask destination</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
  return { login };
}

describe("LoginForm", () => {
  it("submits credentials and navigates to the documents page", async () => {
    const user = userEvent.setup();
    const login = vi.fn().mockResolvedValue({ id: "u1", email: "ada@example.com" });
    renderLoginForm({ login });

    await user.type(screen.getByLabelText("Email address"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(login).toHaveBeenCalledWith({ email: "ada@example.com", password: "password123" });
    expect(await screen.findByText("Documents destination")).toBeInTheDocument();
  });

  it("returns the user to the page they originally requested", async () => {
    const user = userEvent.setup();
    const login = vi.fn().mockResolvedValue({ id: "u1", email: "ada@example.com" });
    renderLoginForm({
      login,
      entry: { pathname: "/login", state: { from: { pathname: "/ask" } } },
    });

    await user.type(screen.getByLabelText("Email address"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText("Ask destination")).toBeInTheDocument();
  });

  it("shows the API error when sign in fails", async () => {
    const user = userEvent.setup();
    const login = vi.fn().mockRejectedValue(new Error("Invalid email or password"));
    renderLoginForm({ login });

    await user.type(screen.getByLabelText("Email address"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
    expect(screen.queryByText("Documents destination")).not.toBeInTheDocument();
  });

  it("toggles password visibility", async () => {
    const user = userEvent.setup();
    renderLoginForm({});

    const passwordInput = screen.getByLabelText("Password");
    expect(passwordInput).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(passwordInput).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(passwordInput).toHaveAttribute("type", "password");
  });
});
