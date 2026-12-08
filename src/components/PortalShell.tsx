"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FileSpreadsheet, Home, ListChecks, LogOut, PlusCircle } from "lucide-react";
import { useState } from "react";
import { CENTRE_NAME } from "@/lib/mpr/constants";

interface PortalShellProps {
  username?: string;
  children: React.ReactNode;
}

export function PortalShell({ username = "admin", children }: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const navItems = [
    { href: "/", label: "Dashboard", icon: Home },
    { href: "/reports", label: "All Reports", icon: ListChecks },
    { href: "/reports/new", label: "New MPR", icon: PlusCircle },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <header className="no-print bg-maroon-900 text-white shadow-md border-b-4 border-amber-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3">
            <div className="h-10 w-10 rounded bg-white text-maroon-900 flex items-center justify-center font-bold shadow-sm">
              <FileSpreadsheet className="h-6 w-6" />
            </div>
            <div>
              <div className="text-sm sm:text-base font-bold tracking-wide leading-tight">
                {CENTRE_NAME}
              </div>
              <div className="text-xs text-maroon-100">
                Monthly Progress Report (MPR) Management Portal
              </div>
            </div>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                    (item.href === "/reports" &&
                      pathname.startsWith("/reports") &&
                      !pathname.startsWith("/reports/new"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
                    active
                      ? "bg-white text-maroon-900 shadow-sm"
                      : "text-maroon-100 hover:bg-maroon-800 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <div className="ml-2 pl-2 border-l border-maroon-700 flex items-center gap-2">
              <span className="hidden md:inline text-xs text-maroon-100">
                User: <strong className="text-white">{username}</strong>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1 rounded bg-maroon-800 hover:bg-maroon-700 border border-maroon-600 px-2.5 py-1.5 text-xs font-medium text-white disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{loggingOut ? "Signing out..." : "Sign Out"}</span>
              </button>
            </div>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5">
        {children}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white py-3 text-center text-xs text-slate-500">
        {CENTRE_NAME} &bull; Monthly Progress Report Portal &bull; Internal Official System
      </footer>
    </div>
  );
}
