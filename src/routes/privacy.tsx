import { createFileRoute } from "@tanstack/react-router";
import { ProsePage, pageHead } from "@/components/app/public-layout";

const TITLE = "Maxfiylik siyosati";
const INTRO = "Biz faqat platforma ishlashi uchun zarur ma'lumotlarni saqlaymiz.";
const SECTIONS = [
  {
    "h": "Qanday ma'lumot saqlanadi",
    "p": "Email, ism va imtihon natijalaringiz. Parolingiz shifrlangan holda saqlanadi."
  },
  {
    "h": "Kim ko'radi",
    "p": "Natijalaringizni faqat siz va vakolatli platforma xodimlari ko'radi."
  },
  {
    "h": "Hisobni o'chirish",
    "p": "Profil sahifasidan hisobni o'chirish so'rovini yuborishingiz mumkin."
  }
];

export const Route = createFileRoute("/privacy")({
  head: () => pageHead(TITLE, INTRO),
  component: () => <ProsePage title={TITLE} intro={INTRO} sections={SECTIONS} />,
});
