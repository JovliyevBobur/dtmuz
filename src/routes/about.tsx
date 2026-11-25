import { createFileRoute } from "@tanstack/react-router";
import { ProsePage, pageHead } from "@/components/app/public-layout";

const TITLE = "Platforma haqida";
const INTRO = "Abituriyent Pro — abituriyentlar uchun bepul, mustaqil tayyorgarlik platformasi.";
const SECTIONS = [
  {
    "h": "Maqsadimiz",
    "p": "Har bir abituriyentga imtihon muhitini oldindan his qilish va bilimini xolis baholash imkonini berish."
  },
  {
    "h": "Butunlay bepul",
    "p": "Platformada pullik tariflar, obunalar yoki to'lovlar yo'q. Barcha imkoniyatlar hamma uchun ochiq."
  },
  {
    "h": "Mustaqil loyiha",
    "p": "Biz DTM bilan rasmiy aloqador emasmiz. Bu DTM formatidagi sinov imtihoni bo'lib, rasmiy natija hisoblanmaydi."
  }
];

export const Route = createFileRoute("/about")({
  head: () => pageHead(TITLE, INTRO),
  component: () => <ProsePage title={TITLE} intro={INTRO} sections={SECTIONS} />,
});
