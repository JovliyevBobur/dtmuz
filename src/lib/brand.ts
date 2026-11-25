export const BRAND = {
  name: "Abituriyent Pro",
  short: "AP",
  tagline: "DTM formatidagi sinov imtihoni — bepul",
  disclaimer:
    "Abituriyent Pro mustaqil ta'lim platformasi. DTM bilan rasmiy aloqasi yo'q; bu DTM formatidagi sinov imtihoni.",
} as const;

export const EXAM = {
  minutes: 120,
  questions: 90,
  maxScore: 189,
  blocks: [
    { key: "main_1", label: "1-asosiy fan", weight: 3.1, range: "1–30" },
    { key: "main_2", label: "2-asosiy fan", weight: 2.1, range: "31–60" },
    { key: "compulsory", label: "Majburiy fanlar", weight: 1.1, range: "61–90" },
  ],
} as const;

export function blockLabel(key: string) {
  return EXAM.blocks.find((b) => b.key === key)?.label ?? key;
}
