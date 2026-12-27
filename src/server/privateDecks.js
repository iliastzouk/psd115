/**
 * Τα ιδιωτικά PDF διαφανειών που σερβίρουν τα /api/psd200-slide και /api/psd200-upload.
 * Κλειστή λίστα: ο client διαλέγει μόνο κλειδί (`?deck=`), ποτέ διαδρομή αρχείου.
 */
export const DEFAULT_PRIVATE_DECK = 'psd200-w01'

export const PRIVATE_DECKS = Object.freeze({
  'psd200-w01': Object.freeze({ pathname: 'psd200/week1/source.pdf', filename: 'PSD200-Week-1.pdf' }),
  ...Object.fromEntries([2, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => [
    `psd200-w${String(n).padStart(2, '0')}`,
    Object.freeze({ pathname: `psd200/week${n}/source.pdf`, filename: `PSD200-Week-${n}.pdf` }),
  ])),
  'psd200-review': Object.freeze({ pathname: 'psd200/review/source.pdf', filename: 'PSD200-review-notes.pdf' }),
  psd110: Object.freeze({ pathname: 'psd110/slides/source.pdf', filename: 'PSD110-slides.pdf' }),
  'psd110-code': Object.freeze({ pathname: 'psd110/code/source.pdf', filename: 'PSD110-code-of-ethics.pdf' }),
  psd215: Object.freeze({ pathname: 'psd215/slides/source.pdf', filename: 'PSD215-slides.pdf' }),
  'psd215-w07': Object.freeze({ pathname: 'psd215/week7/source.pdf', filename: 'PSD215-Week-7.pdf' }),
  psd125: Object.freeze({ pathname: 'psd125/slides/source.pdf', filename: 'PSD125-slides.pdf' }),
  'psd125-w03': Object.freeze({ pathname: 'psd125/week3/source.pdf', filename: 'PSD125-Week-3.pdf' }),
  'psd125-guide': Object.freeze({ pathname: 'psd125/guide/source.pdf', filename: 'PSD125-study-guide.pdf' }),
  psd210: Object.freeze({ pathname: 'psd210/slides/source.pdf', filename: 'PSD210-slides.pdf' }),
})

/** Το ιδιωτικό PDF ενός αιτήματος· null για άγνωστο κλειδί. */
export function privateDeckFor(req) {
  const key = req.query?.deck ?? DEFAULT_PRIVATE_DECK
  return typeof key === 'string' && Object.hasOwn(PRIVATE_DECKS, key) ? PRIVATE_DECKS[key] : null
}
