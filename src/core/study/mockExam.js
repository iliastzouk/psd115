/**
 * Προσομοίωση τελικής εξέτασης (pure): πολλαπλής επιλογής, Σ/Λ και ανοιχτές ερωτήσεις ΜΟΝΟ από τις units που το μάθημα
 * δηλώνει εντός ύλης (`exam` του manifest). Οι units εκπροσωπούνται όσο γίνεται ισότιμα, χωρίς επανάληψη ερώτησης.
 */
import { optionShuffler, shuffle } from '../../utils/shuffle.js'

/** Πλήθη της προσομοίωσης: επιλογή της εφαρμογής, όχι δεδομένο της εξέτασης. Οι ανοιχτές έρχονται από το `exam`. */
export const MOCK_COUNTS = Object.freeze({ mcq: 20, tf: 10 })

/** Τα πλήθη των κλειστών ερωτήσεων ενός μαθήματος: τα δικά του (`exam.mock`) ή της εφαρμογής. */
export const mockCounts = (exam) => ({ mcq: exam.mock?.mcq ?? MOCK_COUNTS.mcq, tf: exam.mock?.tf ?? MOCK_COUNTS.tf })

/** Μία ερώτηση από κάθε unit με τη σειρά, ώσπου να συμπληρωθούν `count` ή να τελειώσει το υλικό. */
function pickAcrossUnits(pools, count, random) {
  const queues = shuffle(pools, random).map((pool) => shuffle(pool, random)).filter((queue) => queue.length)
  const picked = []
  for (let round = 0; picked.length < count && queues.some((queue) => queue.length > round); round += 1) {
    for (const queue of queues) if (picked.length < count && queue.length > round) picked.push(queue[round])
  }
  return picked
}

/**
 * @param {{ study: object, exam: object, random?: () => number, counts?: { mcq: number, tf: number } }} input
 * @returns {{ mcq: object[], tf: object[], open: object[] }}  κάθε ερώτηση έχει και `unitId`
 */
export function buildMockExam({ study, exam, random = Math.random, counts = mockCounts(exam) }) {
  const units = Object.keys(study.units).filter((id) => exam.units[id]?.scope === 'in')
  const closed = (type) => units.map((unitId) => {
    const categories = new Set(study.units[unitId].categories.map((category) => category.id))
    return study.quizQuestions
      .filter((question) => question.type === type && categories.has(question.categoryId))
      .map((question) => ({ ...question, unitId }))
  })
  const open = units.map((unitId) => study.units[unitId].examQuestions().map((question) => ({ ...question, unitId })))
  return {
    mcq: pickAcrossUnits(closed('mcq'), counts.mcq, random).map(optionShuffler(random)),
    tf: pickAcrossUnits(closed('tf'), counts.tf, random),
    open: pickAcrossUnits(open, exam.openQuestions, random),
  }
}

/**
 * Αποτέλεσμα των κλειστών ερωτήσεων. `byUnit`: πρώτα οι πιο αδύναμες units.
 * @param {{ mcq: object[], tf: object[] }} paper
 * @param {Record<string, number>} answers  questionId → index επιλογής
 */
export function gradeMockExam(paper, answers) {
  const units = new Map()
  const result = { total: 0, correct: 0, wrong: 0, blank: 0 }
  for (const question of [...paper.mcq, ...paper.tf]) {
    const unit = units.get(question.unitId) ?? { unitId: question.unitId, correct: 0, total: 0 }
    units.set(question.unitId, unit)
    unit.total += 1
    result.total += 1
    if (!Object.hasOwn(answers, question.id)) result.blank += 1
    else if (answers[question.id] === question.correctIndex) {
      result.correct += 1
      unit.correct += 1
    } else result.wrong += 1
  }
  const byUnit = [...units.values()].sort((a, b) => a.correct / a.total - b.correct / b.total || a.unitId.localeCompare(b.unitId))
  return { ...result, byUnit }
}
