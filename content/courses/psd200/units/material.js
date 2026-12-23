/**
 * Βοηθοί για το υλικό των εβδομάδων του PSD200. Κάθε κάρτα, ερώτηση και απάντηση δηλώνει την πηγή που τη στηρίζει.
 *  - guideMaterial: εβδομάδες ΜΟΝΟ από τον Οδηγό Μελέτης (δεν υπάρχει ακόμα η παρουσίασή τους) → τυπωμένη σελίδα.
 *  - slideMaterial: εβδομάδες από την παρουσίαση → θέση της διαφάνειας στο αρχείο.
 * Τα ids γράφονται ρητά: δεν αλλάζουν και δεν ξαναχρησιμοποιούνται (ids.ledger.json).
 */
const guideRef = (pages) => `(Οδηγός Μελέτης, σελ. ${pages})`

/** 9 → «(Διαφάνεια 9)» · '9–10' → «(Διαφάνειες 9–10)» · κείμενο (π.χ. σελίδα του Οδηγού) → όπως είναι. */
const slideRef = (source) => {
  if (Number.isInteger(source)) return `(Διαφάνεια ${source})`
  return /^[\d–, ]+$/.test(source) ? `(Διαφάνειες ${source})` : `(${source})`
}

const material = (categoryId, ref) => ({
  card: (id, front, back, source) => ({ id, categoryId, front, back: `${back} ${ref(source)}` }),
  /** Πολλαπλής επιλογής: πρώτα η σωστή· η εφαρμογή ανακατεύει τις επιλογές σε κάθε εμφάνιση. */
  mcq: (id, question, correct, wrong, explanation, source) => ({
    id, categoryId, type: 'mcq', question, options: [correct, ...wrong], correctIndex: 0, explanation: `${explanation} ${ref(source)}`,
  }),
  tf: (id, question, isTrue, explanation, source) => ({
    id, categoryId, type: 'tf', question, options: ['Σωστό', 'Λάθος'], correctIndex: isTrue ? 0 : 1, explanation: `${explanation} ${ref(source)}`,
  }),
})

export const guideMaterial = (category) => ({
  ...material(category.id, guideRef),
  /** Ανάπτυξης: `missing` = τι πρέπει να προστεθεί από την παρουσίαση ή το βιβλίο για πλήρη απάντηση. */
  open: (id, question, answer, pages, missing) => ({
    id, question, idealAnswer: `${answer} ${guideRef(pages)}\n\nΣυμπλήρωσε από την παρουσίαση ή το βιβλίο: ${missing}`,
  }),
})

export const slideMaterial = (category) => ({
  ...material(category.id, slideRef),
  open: (id, question, answer, source) => ({ id, question, idealAnswer: `${answer} ${slideRef(source)}` }),
})

/** Εβδομάδα από παρουσίαση: κάθε topic κρατά μαζί τις διαφάνειες, τη θεωρία και το υλικό του. */
export function slideWeek(topics) {
  const list = Object.values(topics)
  return {
    topics,
    categories: [...new Set(list.map((topic) => topic.category))],
    flashcards: list.flatMap((topic) => topic.flashcards),
    quizQuestions: list.flatMap((topic) => topic.quizQuestions),
    examQuestions: list.flatMap((topic) => topic.examQuestions),
  }
}
