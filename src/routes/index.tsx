import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Clock, ListChecks, ShieldCheck, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublicLayout } from "@/components/app/public-layout";
import examImage from "@/assets/exam-preparation.png.asset.json";
import { useSessionUser } from "@/lib/session";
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
  const { user } = useSessionUser();
  return (
    <PublicLayout>
      <section className="relative isolate overflow-hidden border-b bg-hero text-hero-foreground">
        <img src={examImage.url} alt="Kutubxonada kirish imtihoniga tayyorlanayotgan talabalar" className="absolute inset-0 -z-20 h-full w-full object-cover object-right" fetchPriority="high" />
        <div className="hero-shade absolute inset-0 -z-10" />
        <div className="mx-auto max-w-6xl px-5 py-12 md:py-20">
          <div className="max-w-xl">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase text-hero-accent"><span className="h-2 w-2 rounded-full bg-hero-accent"/>100% bepul · DTM formatidagi sinov imtihoni</p>
            <h1 className="mt-6 font-display text-3xl font-semibold leading-tight md:text-5xl">{BRAND.name}</h1>
            <p className="mt-4 text-2xl font-medium">Imtihon kuniga tayyor keling.</p>
            <p className="mt-5 max-w-md text-base leading-relaxed text-hero-muted">Bilimingizni haqiqiy imtihon formatida sinang. Har urinishdan so‘ng natijangizni bilib, xatolaringizni tahlil qiling.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link to={user ? '/exam/new' : '/auth'}>{user ? 'Imtihonni boshlash':'Bepul boshlash'}<ArrowRight/></Link></Button>
              <Button asChild size="lg" variant="ghost" className="border border-hero-muted/40 text-hero-foreground hover:bg-hero-foreground/10 hover:text-hero-foreground"><Link to="/how-it-works">Qanday ishlaydi?</Link></Button>
            </div>
            <div className="mt-9 flex gap-7 border-t border-hero-muted/30 pt-5">{[{n:EXAM.questions,t:'savol'},{n:EXAM.minutes,t:'daqiqa'},{n:EXAM.maxScore,t:'maksimal ball'}].map(s=><div key={s.t}><p className="font-mono text-2xl">{s.n}</p><p className="mt-1 text-xs text-hero-muted">{s.t}</p></div>)}</div>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-6 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: ListChecks, t: "90 ta savol", d: "Ikki asosiy fan va 3 ta majburiy fan." },
          { icon: Clock, t: "120 daqiqa", d: "Vaqt server tomonida hisoblanadi." },
          { icon: Trophy, t: "Darhol natija", d: "Bloklar bo'yicha batafsil tahlil." },
          { icon: ShieldCheck, t: "Halol sinov", d: "Javob kalitlari imtihon tugaguncha yopiq." },
        ].map((f) => (
          <div key={f.t} className="border-l pl-5">
            <f.icon className="h-5 w-5 text-primary" />
            <p className="mt-4 font-semibold">{f.t}</p>
            <p className="mt-1 text-sm text-muted-foreground">{f.d}</p>
          </div>
        ))}
      </section>
    </PublicLayout>
  );
}
