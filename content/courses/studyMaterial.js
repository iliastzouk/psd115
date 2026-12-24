/**
 * Κοινοί βοηθοί για το υλικό μιας εβδομάδας. Κάθε κάρτα, ερώτηση και απάντηση τελειώνει με την πηγή που τη στηρίζει.
 * Τα ids γράφονται ρητά: δεν αλλάζουν και δεν ξαναχρησιμοποιούνται (ids.ledger.json).
 */

/**
 * @param {(source: any) => string} sourceText  πώς γράφεται η πηγή στο τέλος, π.χ. «(Διαφάνεια 9)»
 * @returns {(category: { id: string }) => object}  κατασκευαστές υλικού για μια κατηγορία
 */
export const materialFor = (sourceText) => ({ id: categoryId }) => ({
  card: (id, front, back, source) => ({ id, categoryId, front, back: `${back} ${sourceText(source)}` }),
  /** Πολλαπλής επιλογής: πρώτα η σωστή· η εφαρμογή ανακατεύει τις επιλογές σε κάθε εμφάνιση. */
  mcq: (id, question, correct, wrong, explanation, source) => ({
    id, categoryId, type: 'mcq', question, options: [correct, ...wrong], correctIndex: 0, explanation: `${explanation} ${sourceText(source)}`,
  }),
  tf: (id, question, isTrue, explanation, source) => ({
    id, categoryId, type: 'tf', question, options: ['Σωστό', 'Λάθος'], correctIndex: isTrue ? 0 : 1, explanation: `${explanation} ${sourceText(source)}`,
  }),
  open: (id, question, answer, source) => ({ id, question, idealAnswer: `${answer} ${sourceText(source)}` }),
})

/** Μια εβδομάδα: κάθε topic κρατά μαζί τη θεωρία και το υλικό του. */
export function studyWeek(topics) {
  const list = Object.values(topics)
  return {
    topics,
    categories: [...new Set(list.map((topic) => topic.category))],
    flashcards: list.flatMap((topic) => topic.flashcards),
    quizQuestions: list.flatMap((topic) => topic.quizQuestions),
    examQuestions: list.flatMap((topic) => topic.examQuestions),
  }
}

const ACCENTS = ['sky', 'emerald', 'violet']
export const accentAt = (index) => ACCENTS[index % ACCENTS.length]
const LESSON_FIELDS = ['sections', 'examQuestions', 'progressChecklist', 'traps', 'memoryHackLines', 'sourceNote']

/** Το `lesson` ενός topic από το υλικό της εβδομάδας του. `index` = η θέση του μέσα στην εβδομάδα (δίνει το χρώμα). */
export const topicLesson = (content, index, pptRange) => ({
  pptRange,
  accent: accentAt(index),
  categoryId: content.category.id,
  flashcards: content.flashcards.map((card) => card.id),
  lessonQuizIds: content.quizQuestions.map((question) => question.id),
  ...Object.fromEntries(LESSON_FIELDS.filter((field) => field in content).map((field) => [field, content[field]])),
})
