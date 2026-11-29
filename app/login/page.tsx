import { AuthForm } from "@/src/components/AuthForm";
import { DEMO_SIGN_IN } from "@/src/lib/demo-flag";

export default function TeacherLoginPage() {
  return <AuthForm role="teacher" demo={DEMO_SIGN_IN} />;
}
