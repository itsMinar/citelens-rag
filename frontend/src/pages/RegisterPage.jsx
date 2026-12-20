import { AuthLayout } from "../components/auth/AuthLayout.jsx";
import { RegisterForm } from "../components/auth/RegisterForm.jsx";

export function RegisterPage() {
  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start building a private knowledge base and get grounded answers from your documents."
    >
      <RegisterForm />
    </AuthLayout>
  );
}
