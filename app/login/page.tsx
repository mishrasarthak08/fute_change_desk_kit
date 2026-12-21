import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if (await currentUser()) redirect("/projects");
  const showDemoHint = process.env.NODE_ENV !== "production";

  return (
    <main className="mx-auto mt-24 max-w-sm px-4">
      <h1 className="text-2xl font-semibold">Project Change Desk</h1>
      <p className="mt-1 text-sm text-gray-600">Log in with your work account.</p>
      <LoginForm />
      {showDemoHint && (
        <p className="mt-6 text-sm text-gray-600">
          Demo accounts: alpha.designer@alpha.test, alpha.reviewer@alpha.test,
          alpha.marketing@alpha.test, alpha.sales@alpha.test, beta.reviewer@beta.test,
          beta.designer@beta.test. Password: SEED_PASSWORD from .env.
        </p>
      )}
    </main>
  );
}
