/** Mirrors public.compute_score in the database: 3.1 / 2.1 / 1.1 per correct answer, no negative marks. */
export function computeScore(main1: number, main2: number, compulsory: number) {
  return Math.round((main1 * 3.1 + main2 * 2.1 + compulsory * 1.1) * 10) / 10;
}
