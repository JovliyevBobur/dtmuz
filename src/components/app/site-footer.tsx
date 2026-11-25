import { Link } from "@tanstack/react-router";
import { BRAND } from "@/lib/brand";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <p className="max-w-xl">{BRAND.disclaimer}</p>
        <div className="flex gap-4">
          <Link to="/privacy" className="hover:text-foreground">Maxfiylik</Link>
          <Link to="/terms" className="hover:text-foreground">Shartlar</Link>
          <Link to="/faq" className="hover:text-foreground">Savol-javob</Link>
        </div>
      </div>
    </footer>
  );
}

export function PageShell({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>;
}
