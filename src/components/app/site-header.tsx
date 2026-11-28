import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Menu } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useIsStaff, useSessionUser } from "@/lib/session";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

const PUBLIC_LINKS = [
  { to: "/how-it-works", label: "Ishlash tartibi" },
  { to: "/about", label: "Platforma haqida" },
  { to: "/faq", label: "Savol-javob" },
] as const;

const APP_LINKS = [
  { to: "/dashboard", label: "Kabinet" },
  { to: "/exam/new", label: "Imtihon" },
  { to: "/history", label: "Tarix" },
  { to: "/profile", label: "Profil" },
  { to: "/notifications", label: "Xabarlar" },
] as const;

export function SiteHeader() {
  const { user, ready } = useSessionUser();
  const staff = useIsStaff(user?.id);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const links = user ? APP_LINKS : PUBLIC_LINKS;

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Logo />
        <nav className="ml-6 hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "text-foreground bg-secondary" }}
            >
              {l.label}
            </Link>
          ))}
          {staff && (
            <Link to="/admin" className="rounded-md px-3 py-1.5 text-sm text-accent-foreground hover:underline">
              Admin
            </Link>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {ready && !user && (
            <Button asChild size="sm">
              <Link to="/auth">Kirish</Link>
            </Button>
          )}
          {user && (
            <Button variant="ghost" size="sm" onClick={signOut} className="hidden lg:inline-flex">
              <LogOut className="mr-1 h-4 w-4" /> Chiqish
            </Button>
          )}
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menyu">
            <Menu className="h-4 w-4" />
          </Button>
        </div>
      </div>
      {open && (
        <nav className="flex flex-col gap-1 border-t px-4 py-3 lg:hidden">
          {links.map((l) => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="rounded-md px-2 py-2 text-sm">
              {l.label}
            </Link>
          ))}
          {staff && <Link to="/admin" className="rounded-md px-2 py-2 text-sm">Admin</Link>}
          {user && (
            <Button variant="ghost" onClick={signOut} className="justify-start text-destructive">
              Chiqish
            </Button>
          )}
        </nav>
      )}
    </header>
  );
}
