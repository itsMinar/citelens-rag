import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { RegisterForm } from "../../src/components/auth/RegisterForm.jsx";
import { AuthContext } from "../../src/context/authContext.js";

function renderRegisterForm(register = vi.fn()) {
  render(
    <AuthContext.Provider
      value={{ register, token: null, user: null, initializing: false, isAuthenticated: false }}
    >
      <MemoryRouter initialEntries={["/register"]}>
        <Routes>
          <Route path="/register" element={<RegisterForm />} />
          <Route path="/documents" element={<p>Documents destination</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
  return { register };
}

describe("RegisterForm", () => {
  it("creates an account and navigates to the documents page", async () => {
    const user = userEvent.setup();
    const register = vi.fn().mockResolvedValue({ id: "u2", email: "new@example.com" });
    renderRegisterForm(register);

    await user.type(screen.getByLabelText("Email address"), "new@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.type(screen.getByLabelText("Confirm password"), "password123");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(register).toHaveBeenCalledWith({ email: "new@example.com", password: "password123" });
    expect(await screen.findByText("Documents destination")).toBeInTheDocument();
  });

  it("rejects short passwords before calling the API", async () => {
    const user = userEvent.setup();
    const register = vi.fn();
    renderRegisterForm(register);

    await user.type(screen.getByLabelText("Email address"), "new@example.com");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.type(screen.getByLabelText("Confirm password"), "short");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Password must be at least 8 characters.",
    );
    expect(register).not.toHaveBeenCalled();
  });

  it("rejects mismatched passwords before calling the API", async () => {
    const user = userEvent.setup();
    const register = vi.fn();
    renderRegisterForm(register);

    await user.type(screen.getByLabelText("Email address"), "new@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.type(screen.getByLabelText("Confirm password"), "password456");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Passwords do not match.");
    expect(register).not.toHaveBeenCalled();
  });

  it("shows the API error when registration fails", async () => {
    const user = userEvent.setup();
    const register = vi
      .fn()
      .mockRejectedValue(new Error("An account with this email already exists"));
    renderRegisterForm(register);

    await user.type(screen.getByLabelText("Email address"), "taken@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.type(screen.getByLabelText("Confirm password"), "password123");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "An account with this email already exists",
    );
  });
});
