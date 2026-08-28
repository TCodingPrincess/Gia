"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { UserRole } from "@/lib/types";

export function Header({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { href: "/dashboard", label: "Tổng quan" },
    { href: "/insights/materials", label: "Vật liệu" },
    { href: "/insights/machines", label: "Máy ép" },
    { href: "/insights/parts", label: "Linh kiện" },
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/dashboard" className="flex items-center gap-2">
          <span className="font-display text-lg text-foreground">Gia</span>
          <span className="hidden text-xs tracking-wide text-muted-foreground sm:inline">
            Chi phí sản xuất
          </span>
        </Link>

        <nav className="no-scrollbar flex flex-1 items-center gap-1 overflow-x-auto sm:justify-center">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname?.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`shrink-0 rounded-full px-3 py-1.5 text-sm transition ${
                  active
                    ? "bg-accent-soft text-accent-strong"
                    : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {role === "admin" && (
            <Link
              href="/admin"
              className="rounded-full border border-border px-3 py-1.5 text-sm text-foreground transition hover:bg-surface-muted"
            >
              Quản trị
            </Link>
          )}
          <button
            onClick={handleLogout}
            className="rounded-full px-3 py-1.5 text-sm text-muted-foreground transition hover:bg-surface-muted hover:text-foreground"
          >
            Đăng xuất
          </button>
        </div>
      </div>
    </header>
  );
}
