import { Link } from "@tanstack/react-router";
import { BRAND } from "@/lib/brand";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary font-display text-xs font-bold text-primary-foreground">
        {BRAND.short}
      </span>
      <span className="font-display text-sm font-semibold tracking-tight">{BRAND.name}</span>
    </Link>
  );
}
