import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, UserPlus } from "lucide-react";
import { useAuth } from "../../hooks/useAuth.js";
import { Alert } from "../ui/Alert.jsx";
import { Button } from "../ui/Button.jsx";
import { TextField } from "../ui/TextField.jsx";

export function RegisterForm() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register({ email, password });
      navigate("/documents", { replace: true });
    } catch (err) {
      setError(err?.message || "Unable to create your account. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const passwordToggle = (
    <button
      type="button"
      onClick={() => setShowPassword((visible) => !visible)}
      className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
      aria-label={showPassword ? "Hide password" : "Show password"}
    >
      {showPassword ? (
        <EyeOff className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Eye className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error ? <Alert variant="error">{error}</Alert> : null}

      <TextField
        label="Email address"
        id="register-email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        icon={Mail}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
      />

      <TextField
        label="Password"
        id="register-password"
        type={showPassword ? "text" : "password"}
        autoComplete="new-password"
        placeholder="At least 8 characters"
        icon={Lock}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        hint="Use at least 8 characters."
        rightElement={passwordToggle}
        required
      />

      <TextField
        label="Confirm password"
        id="register-confirm-password"
        type={showPassword ? "text" : "password"}
        autoComplete="new-password"
        placeholder="Re-enter your password"
        icon={Lock}
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        required
      />

      <Button type="submit" size="lg" loading={submitting} className="w-full">
        {submitting ? "Creating account..." : "Create account"}
        {!submitting ? <UserPlus className="h-4 w-4" aria-hidden="true" /> : null}
      </Button>

      <p className="text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Sign in
        </Link>
      </p>
    </form>
  );
}
