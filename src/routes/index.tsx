import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Clock, ListChecks, ShieldCheck, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublicLayout } from "@/components/app/public-layout";
import { BRAND, EXAM } from "@/lib/brand";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Abituriyent Pro — DTM formatidagi bepul sinov imtihoni" },
      { name: "description", content: "90 savol, 120 daqiqa, 189 ballik tizim. Ikki asosiy fan va majburiy blok bo'yicha bepul sinov imtihoni." },
      { property: "og:title", content: "Abituriyent Pro — DTM formatidagi bepul sinov imtihoni" },
      { property: "og:description", content: "90 savol, 120 daqiqa, 189 ball. Natijangizni darhol bilib oling." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <PublicLayout>
      <section className="relative overflow-hidden border-b bg-grid">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 md:grid-cols-[1.2fr_1fr] md:py-28">
          <div>
            <span className="inline-flex rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground">
              100% bepul · {BRAND.tagline.split(" — ")[0]}
            </span>
            <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.1] tracking-tight md:text-6xl">
              Imtihon kuniga <span className="text-primary">tayyor</span> keling.
            </h1>
            <p className="mt-6 max-w-lg text-lg text-muted-foreground">
              Haqiqiy formatdagi 90 savol, 120 daqiqa va 189 ballik baholash. Har urinishdan so'ng xatolaringizni tahlil qiling.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/auth">Bepul boshlash <ArrowRight className="ml-1 h-4 w-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/how-it-works">Qanday ishlaydi?</Link>
              </Button>
            </div>
          </div>
          <div className="rounded-2xl border bg-card p-6 shadow-sm">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Baholash tizimi</p>
            <div className="mt-4 divide-y">
              {EXAM.blocks.map((b) => (
                <div key={b.key} className="flex items-center justify-between py-4">
                  <div>
                    <p className="font-medium">{b.label}</p>
                    <p className="text-sm text-muted-foreground">Savollar {b.range}</p>
                  </div>
                  <p className="font-mono text-lg text-primary">×{b.weight}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between rounded-lg bg-secondary px-4 py-3">
              <span className="text-sm">Maksimal ball</span>
              <span className="font-mono text-2xl font-bold">{EXAM.maxScore}</span>
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-16 md:grid-cols-4">
        {[
          { icon: ListChecks, t: "90 ta savol", d: "Ikki asosiy fan va 3 ta majburiy fan." },
          { icon: Clock, t: "120 daqiqa", d: "Vaqt server tomonida hisoblanadi." },
          { icon: Trophy, t: "Darhol natija", d: "Bloklar bo'yicha batafsil tahlil." },
          { icon: ShieldCheck, t: "Halol sinov", d: "Javob kalitlari imtihon tugaguncha yopiq." },
        ].map((f) => (
          <div key={f.t} className="rounded-xl border bg-card p-5">
            <f.icon className="h-5 w-5 text-primary" />
            <p className="mt-4 font-semibold">{f.t}</p>
            <p className="mt-1 text-sm text-muted-foreground">{f.d}</p>
          </div>
        ))}
      </section>
    </PublicLayout>
  );
}
