/** Shared by the build (index) and the browser (queries) so Hebrew and English match the same way. */
const FINALS: Record<string, string> = { 'ם': 'מ', 'ן': 'נ', 'ץ': 'צ', 'ף': 'פ', 'ך': 'כ' };

export function normalizeText(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[֑-ׇ]/g, '') // niqqud + cantillation
    .replace(/[ם ן ץ ף ך]/g, (c) => FINALS[c] ?? c)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ') // punctuation → space
    .replace(/\s+/g, ' ')
    .trim();
}

/** "07", "#7", "no 7", "no. 07" → 7. Anything else → null. */
export function parseNumberQuery(q: string): number | null {
  const m = q.trim().match(/^(?:no\.?\s*|#\s*)?0*(\d{1,3})$/i);
  return m ? Number(m[1]) : null;
}
