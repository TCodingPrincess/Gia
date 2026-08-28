import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <div className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm animate-fade-in">
        <div className="mb-10 text-center">
          <p className="text-xs tracking-[0.3em] text-muted-foreground uppercase">Gia</p>
          <h1 className="mt-3 font-display text-3xl text-foreground">Dashboard chi phí sản xuất</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Nhập mật khẩu được cấp để tiếp tục.
          </p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
