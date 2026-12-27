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

/** «7–11, 13» → [7, 8, 9, 10, 11, 13]. Κενό για πηγή που δεν είναι αριθμοί διαφανειών. */
export const slideNumbers = (source) => (/^\d+(?:[–, ]+\d+)*$/.test(String(source))
  ? String(source).split(', ').flatMap((part) => {
    const [from, to = from] = part.split('–').map(Number)
    return Array.from({ length: to - from + 1 }, (_, index) => from + index)
  })
  : [])

/** Σαν το slideNumbers, και για σύνθετη πηγή που γράφει ολόκληρη την παρουσίαση `deck`: «<deck>, διαφ. 2, και 1η τηλεσυνάντηση» → [2]. */
export const deckSlideNumbers = (deck) => (source) => {
  const own = slideNumbers(source)
  // «και 2η τηλεσυνάντηση» δεν είναι διαφάνεια: γι' αυτό ο αριθμός δεν πρέπει να συνεχίζει με «η».
  return own.length ? own : String(source).toLowerCase().split(`${deck.toLowerCase()}, διαφ. `).slice(1)
    .flatMap((rest) => slideNumbers((/^\d+(?:(?:–|, | και )\d+(?![\dη]))*/.exec(rest)?.[0] ?? '').replaceAll(' και ', ', ')))
}

/**
 * Σύντομη γραφή ενός θέματος. Κάθε θέμα έχει μία προεπιλεγμένη πηγή· όποιο στοιχείο στηρίζεται αλλού τη γράφει στο τέλος του.
 * Οι αριθμοί των στοιχείων γράφονται ρητά: δίνουν σταθερά ids (`<idPrefix>-<key>-c1`), όποια σειρά κι αν έχουν.
 *
 * sections [αριθμός, τίτλος, κείμενο, πηγή?] · cards [αριθμός, ερώτηση, απάντηση, πηγή?] · quiz [αριθμός, ερώτηση, σωστό, [λάθος ×3],
 * εξήγηση, πηγή?] · tf [αριθμός, πρόταση, ισχύει;, εξήγηση, πηγή?] · open [αριθμός, ερώτηση, απάντηση, πηγή?] · traps [αριθμός, λάθος, σωστό].
 * slides = οι διαφάνειες της πηγής του θέματος μαζί με όσες επικαλείται η θεωρία, μια κάρτα ή μια ερώτηση κουίζ (`numbersOf`: πηγή → διαφάνειες).
 * Οι ερωτήσεις ανάπτυξης δεν μετρούν: συχνά απλώνονται σε όλη την εβδομάδα, που έχει τη δική της προβολή.
 */
export function topicWriter(idPrefix, cite, sourceLine = cite, numbersOf = slideNumbers) {
  const build = materialFor((source) => `(${cite(source)})`)
  return (key, label, source, { sections, cards, quiz, tf = [], open, traps, memory, checklist, note }) => {
    const prefix = `${idPrefix}-${key}`
    const category = { id: prefix, label }
    const make = build(category)
    const cited = [[sections, 3], [cards, 3], [quiz, 5], [tf, 4]].flatMap(([items, at]) => items.map((item) => item[at]).filter(Boolean))
    return {
      category,
      source: sourceLine(source),
      slides: [...new Set([source, ...cited].flatMap(numbersOf))].sort((a, b) => a - b),
      sections: sections.map(([n, title, body, from = source]) => ({ id: `${prefix}-s${n}`, title, body: `${body.trim()}\n\n(${cite(from)})` })),
      flashcards: cards.map(([n, front, back, from = source]) => make.card(`${prefix}-c${n}`, front, back, from)),
      quizQuestions: [
        ...quiz.map(([n, question, correct, wrong, explanation, from = source]) => make.mcq(`${prefix}-q${n}`, question, correct, wrong, explanation, from)),
        ...tf.map(([n, question, isTrue, explanation, from = source]) => make.tf(`${prefix}-tf${n}`, question, isTrue, explanation, from)),
      ],
      examQuestions: open.map(([n, question, answer, from = source]) => make.open(`${prefix}-e${n}`, question, `${answer.trim()}\n\n`, from)),
      traps: traps.map(([n, wrong, correct]) => ({ id: `${prefix}-t${n}`, wrong, correct })),
      memoryHackLines: memory,
      progressChecklist: checklist,
      ...(note ? { sourceNote: note } : {}),
    }
  }
}

/** Το `study` ενός μαθήματος από τις ενότητές του (units[id] = studyWeek(...))· ενότητα χωρίς υλικό μένει κενή. */
export function courseStudy(course, units) {
  const empty = { categories: [], flashcards: [], quizQuestions: [], examQuestions: [] }
  const of = (unit) => units[unit.id] ?? empty
  const categories = course.units.flatMap((unit) => of(unit).categories)
  const labels = new Map(categories.map((category) => [category.id, category.label]))
  return {
    categories,
    unitCategories: Object.fromEntries(course.units.map((unit) => [unit.id, of(unit).categories])),
    flashcards: course.units.flatMap((unit) => of(unit).flashcards),
    quizQuestions: course.units.flatMap((unit) => of(unit).quizQuestions),
    getCategoryLabel: (categoryId) => labels.get(categoryId) ?? categoryId,
    examQuestions: Object.fromEntries(course.units.map((unit) => [unit.id, () => of(unit).examQuestions])),
  }
}

/** Μάθημα μιας unit εκτός ύλης: σύντομη σύνοψη από τον Οδηγό Μελέτης, χωρίς κάρτες ή ερωτήσεις. */
export const outlineLesson = (outline, index, outNote) => ({
  intro: outline.summary,
  focusAreas: outline.focus,
  keywords: outline.keywords,
  sourcePage: outline.sourcePage,
  accent: accentAt(index),
  sourceNote: [outNote, outline.sourceNote].filter(Boolean).join(' '),
})
