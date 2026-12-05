const MAP: Record<string, string> = {
  AUTH_REQUIRED: "Avval tizimga kiring.",
  EMAIL_NOT_CONFIRMED: "Imtihonni boshlash uchun emailingizni tasdiqlang.",
  ACCOUNT_BLOCKED: "Hisobingiz bloklangan. Yordam uchun murojaat qiling.",
  RATE_LIMITED: "Bir soatda juda ko'p urinish. Birozdan so'ng qayta urinib ko'ring.",
  INVALID_SUBJECTS: "Ikki xil asosiy fanni tanlang.",
  COMPULSORY_CONFIG_INVALID: "Majburiy fanlar sozlamasi to'liq emas. Administrator bilan bog'laning.",
  NO_TESTS_AVAILABLE: "Tanlangan fan uchun hozircha faol test yo'q",
  EXAM_ASSEMBLY_FAILED: "Imtihonni yig'ishda xatolik. Qayta urinib ko'ring.",
  FORBIDDEN: "Bu amal uchun ruxsat yo'q.",
  NOT_FOUND: "Ma'lumot topilmadi.",
  TEST_SET_LOCKED: "Faol testni tahrirlash mumkin emas.",
  TEST_SET_INVALID: "Test hali to'liq emas.",
  BULK_IMPORT_COUNT: "Savollar soni fan uchun belgilangan 10 yoki 30 taga mos bo‘lishi kerak.",
  BULK_IMPORT_INVALID: "Savol matni, barcha A–D variantlari va javob kalitlarini tekshiring.",
  BULK_IMPORT_NOT_EMPTY: "Bu to‘plamda savollar mavjud. Ommaviy yuklash uchun yangi yoki bo‘sh to‘plam tanlang.",
};

export function friendlyError(err: unknown): string {
  const e = err as { message?: string; details?: string } | null;
  const msg = e?.message ?? "";
  for (const key of Object.keys(MAP)) {
    if (msg.includes(key)) return e?.details && key === "NO_TESTS_AVAILABLE" ? `${MAP[key]}: ${e.details}.` : (MAP[key] ?? "Xatolik yuz berdi.");
  }
  if (msg.includes("Invalid login credentials")) return "Email yoki parol noto'g'ri.";
  if (msg.includes("Email not confirmed")) return "Email hali tasdiqlanmagan. Pochtangizni tekshiring.";
  if (msg.includes("already registered")) return "Bu email bilan hisob mavjud.";
  if (msg.toLowerCase().includes("password")) return "Parol talablarga mos emas (kamida 8 belgi).";
  return "Xatolik yuz berdi. Qayta urinib ko'ring.";
}
