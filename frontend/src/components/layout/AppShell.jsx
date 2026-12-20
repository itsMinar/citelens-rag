import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { FileText, LogOut, Menu, MessageSquareText, X } from "lucide-react";
import { useAuth } from "../../hooks/useAuth.js";
import { cn } from "../../lib/cn.js";
import { getInitials } from "../../lib/format.js";
import { BrandMark } from "../BrandMark.jsx";
import { Button } from "../ui/Button.jsx";

const NAV_ITEMS = [
  { to: "/documents", label: "Documents", icon: FileText },
  { to: "/ask", label: "Ask AI", icon: MessageSquareText },
];

function NavLinks({ onNavigate }) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Main navigation">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-white/10 text-white shadow-sm ring-1 ring-white/10"
                : "text-slate-400 hover:bg-white/5 hover:text-slate-100",
            )
          }
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function SidebarFooter({ email, onLogout }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-violet-500 text-sm font-bold text-white">
          {getInitials(email)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-white">{email || "Signed in"}</p>
          <p className="text-[11px] text-slate-400">Personal workspace</p>
        </div>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={onLogout}
        className="mt-3 w-full justify-start text-slate-300 hover:bg-white/10 hover:text-white"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        Sign out
      </Button>
    </div>
  );
}

export function AppShell() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const email = user?.email ?? "";

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-white/5 bg-slate-950 px-5 py-6 lg:flex">
        <BrandMark theme="dark" className="px-1" />
        <div className="mt-10 flex-1">
          <p className="mb-3 px-3 text-[11px] font-semibold tracking-widest text-slate-500 uppercase">
            Workspace
          </p>
          <NavLinks />
        </div>
        <SidebarFooter email={email} onLogout={logout} />
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-72">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/80 px-4 py-3 backdrop-blur lg:hidden">
          <BrandMark showSubtitle={false} />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </header>

        {mobileOpen ? (
          <div className="animate-fade-in border-b border-slate-200 bg-slate-950 px-4 py-4 lg:hidden">
            <NavLinks onNavigate={() => setMobileOpen(false)} />
            <div className="mt-4">
              <SidebarFooter email={email} onLogout={logout} />
            </div>
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
