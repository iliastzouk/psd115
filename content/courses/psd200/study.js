/**
 * PSD200 — σκόπιμα κενό study dataset μέχρι να επιμεληθεί το πραγματικό περιεχόμενο.
 *
 * Δεν προστίθενται ενδεικτικές/φανταστικές κάρτες, ερωτήσεις ή απαντήσεις.
 * Το manifest παραμένει εκτός του ενεργού COURSES registry όσο αυτό το dataset είναι κενό.
 */
const unitIds = Array.from({ length: 13 }, (_, index) => `w${String(index + 1).padStart(2, '0')}`)

export const study = {
  categories: [],
  unitCategories: Object.fromEntries(unitIds.map((id) => [id, []])),
  flashcards: [],
  quizQuestions: [],
  getCategoryLabel: (categoryId) => categoryId,
  examQuestions: Object.fromEntries(unitIds.map((id) => [id, () => []])),
}
