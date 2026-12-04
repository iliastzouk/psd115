/**
 * PSD200 — σκόπιμα κενό study dataset μέχρι να επιμεληθεί το πραγματικό περιεχόμενο.
 *
 * Δεν προστίθενται ενδεικτικές/φανταστικές κάρτες, ερωτήσεις ή απαντήσεις.
 * Το manifest παραμένει εκτός του ενεργού COURSES registry όσο αυτό το dataset είναι κενό.
 */
import { course } from './course.js'

const unitIds = course.units.map((unit) => unit.id)

export const study = {
  categories: [],
  unitCategories: Object.fromEntries(unitIds.map((id) => [id, []])),
  flashcards: [],
  quizQuestions: [],
  getCategoryLabel: (categoryId) => categoryId,
  examQuestions: Object.fromEntries(unitIds.map((id) => [id, () => []])),
}
