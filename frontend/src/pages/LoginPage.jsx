import { AuthLayout } from "../components/auth/AuthLayout.jsx";
import { LoginForm } from "../components/auth/LoginForm.jsx";

export function LoginPage() {
  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your workspace to manage documents and ask questions with cited answers."
    >
      <LoginForm />
    </AuthLayout>
  );
}
