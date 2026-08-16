/**
 * Flexible, fuzzy, multi-token, and subsequence search helper.
 * Supports matching queries with:
 * - Direct substring (case-insensitive)
 * - Multi-word tokens in any order ('cover black' matches 'Matte Black Mobile Cover')
 * - Subsequence characters ('tg' matches 'Tempered Glass', 'ip13' matches 'iPhone 13')
 * - Numeric/phone numbers with stripped non-digits
 */
export function matchesSearch(text: string | null | undefined, query: string | null | undefined): boolean {
  if (!query || !query.trim()) return true;
  if (!text) return false;

  const cleanText = text.toLowerCase().trim();
  const cleanQuery = query.toLowerCase().trim();

  // 1. Direct substring match
  if (cleanText.includes(cleanQuery)) return true;

  // 2. All space/delimiter-separated query tokens present in text
  const queryTokens = cleanQuery.split(/[\s\-_,./]+/).filter(Boolean);
  if (queryTokens.length > 1) {
    const textTokens = cleanText.split(/[\s\-_,./]+/).filter(Boolean);
    const allTokensMatch = queryTokens.every(qToken =>
      cleanText.includes(qToken) || textTokens.some(t => t.startsWith(qToken))
    );
    if (allTokensMatch) return true;
  }

  // 3. Subsequence match (characters in sequence, for abbreviations like 'cvr', 'temp', 'ip14')
  if (cleanQuery.length >= 2) {
    const compactText = cleanText.replace(/[\s\-_,./]/g, '');
    const compactQuery = cleanQuery.replace(/[\s\-_,./]/g, '');
    let tIdx = 0;
    let qIdx = 0;
    while (tIdx < compactText.length && qIdx < compactQuery.length) {
      if (compactText[tIdx] === compactQuery[qIdx]) {
        qIdx++;
      }
      tIdx++;
    }
    if (qIdx === compactQuery.length) return true;
  }

  // 4. Numeric / phone match (digits only)
  const digitsQuery = cleanQuery.replace(/\D/g, '');
  if (digitsQuery.length >= 2) {
    const digitsText = cleanText.replace(/\D/g, '');
    if (digitsText.includes(digitsQuery)) return true;
  }

  return false;
}
