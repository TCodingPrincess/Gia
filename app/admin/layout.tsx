import Link from "next/link";
import { redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { getSession } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "admin") redirect("/dashboard");

  const tabs = [
    { href: "/admin", label: "Tổng quan hệ thống" },
    { href: "/admin/code", label: "Sửa code" },
    { href: "/admin/chat", label: "Hỏi đáp AI" },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Header role={session.role} />
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex gap-1 border-b border-border">
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className="rounded-t-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-surface-muted hover:text-foreground"
            >
              {tab.label}
            </Link>
          ))}
        </div>
        {children}
      </div>
    </div>
  );
}
