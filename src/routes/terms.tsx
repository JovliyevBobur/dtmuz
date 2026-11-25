import { createFileRoute } from "@tanstack/react-router";
import { ProsePage, pageHead } from "@/components/app/public-layout";

const TITLE = "Foydalanish shartlari";
const INTRO = "Platformadan foydalanish orqali siz quyidagi shartlarga rozilik bildirasiz.";
const SECTIONS = [
  {
    "h": "Halollik",
    "p": "Imtihon savollarini tarqatish va avtomatlashtirilgan vositalardan foydalanish taqiqlanadi."
  },
  {
    "h": "Natijalar",
    "p": "Natijalar faqat tayyorgarlik maqsadida beriladi va rasmiy hujjat emas."
  },
  {
    "h": "Hisob",
    "p": "Qoidabuzarlik aniqlansa, hisob bloklanishi mumkin."
  }
];

export const Route = createFileRoute("/terms")({
  head: () => pageHead(TITLE, INTRO),
  component: () => <ProsePage title={TITLE} intro={INTRO} sections={SECTIONS} />,
});
