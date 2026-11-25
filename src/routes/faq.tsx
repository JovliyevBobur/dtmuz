import { createFileRoute } from "@tanstack/react-router";
import { ProsePage, pageHead } from "@/components/app/public-layout";

const TITLE = "Savol-javob";
const INTRO = "Eng ko'p beriladigan savollarga javoblar.";
const SECTIONS = [
  {
    "h": "Platforma pullikmi?",
    "p": "Yo'q. Abituriyent Pro to'liq bepul."
  },
  {
    "h": "Bu rasmiy DTM imtihonimi?",
    "p": "Yo'q. Bu DTM formatidagi sinov imtihoni; natijalar faqat tayyorgarlik uchun."
  },
  {
    "h": "Internet uzilsa nima bo'ladi?",
    "p": "Belgilagan javoblaringiz serverda saqlangan. Sahifani qayta ochsangiz, imtihon qolgan vaqtdan davom etadi."
  },
  {
    "h": "Noto'g'ri javob uchun ball ayiriladimi?",
    "p": "Yo'q, manfiy ball yo'q."
  },
  {
    "h": "Necha marta topshirish mumkin?",
    "p": "Cheklanmagan, lekin bir soatda ko'pi bilan 10 ta urinish."
  }
];

export const Route = createFileRoute("/faq")({
  head: () => pageHead(TITLE, INTRO),
  component: () => <ProsePage title={TITLE} intro={INTRO} sections={SECTIONS} />,
});
