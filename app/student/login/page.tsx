import { AuthForm } from "@/src/components/AuthForm";
import { DEMO_SIGN_IN } from "@/src/lib/demo-flag";

export default function StudentLoginPage() {
  return <AuthForm role="student" demo={DEMO_SIGN_IN} />;
}
