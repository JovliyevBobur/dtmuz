import { createFileRoute } from "@tanstack/react-router";
import { ProsePage, pageHead } from "@/components/app/public-layout";

const TITLE = "Ishlash tartibi";
const INTRO = "Ro'yxatdan o'tishdan natijagacha bo'lgan yo'l to'rt qadamdan iborat.";
const SECTIONS = [
  {
    "h": "1. Ro'yxatdan o'ting",
    "p": "Email orqali hisob oching va emailingizni tasdiqlang."
  },
  {
    "h": "2. Ikki asosiy fanni tanlang",
    "p": "1-asosiy fan har bir to'g'ri javob uchun 3.1 ball, 2-asosiy fan 2.1 ball beradi. Majburiy blok (30 savol) — 1.1 ball."
  },
  {
    "h": "3. 120 daqiqa ichida yeching",
    "p": "Javoblar avtomatik saqlanadi. Savolni keyinroq ko'rish uchun belgilashingiz mumkin. Vaqt tugasa imtihon o'zi topshiriladi."
  },
  {
    "h": "4. Natijani tahlil qiling",
    "p": "Umumiy ball (maksimal 189), bloklar bo'yicha natija va har bir savol bo'yicha to'g'ri javob ko'rsatiladi. Noto'g'ri javob uchun ball ayirilmaydi."
  }
];

export const Route = createFileRoute("/how-it-works")({
  head: () => pageHead(TITLE, INTRO),
  component: () => <ProsePage title={TITLE} intro={INTRO} sections={SECTIONS} />,
});
