/**
 * Ημερομηνίες του προγράμματος μελέτης, και πότε μια unit μετρά ως διαβασμένη (pure). Το πρόγραμμα ημερών: termPlan.js.
 *
 * Ημερομηνίες: κείμενο YYYY-MM-DD, χωρίς ώρα και ζώνη ώρας.
 */
import { toGlobalId } from '../academic/ids.js'

const DAY = 86400000

const toUtc = (date) => Date.parse(`${date}T00:00:00Z`)
export const daysBetween = (from, to) => Math.round((toUtc(to) - toUtc(from)) / DAY)
export const addDays = (date, days) => new Date(toUtc(date) + days * DAY).toISOString().slice(0, 10)
/** Η ημερομηνία στο ρολόι του χρήστη. */
export const localDate = (now) => [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-')

/**
 * Διαβασμένη εβδομάδα: έχουν προβληθεί όλες οι κάρτες και έχει τσεκαριστεί όλη η λίστα ελέγχου των θεμάτων της.
 * @param {{ courseId: string, cards: string[], topics: { id: string, items: number }[], progress: { flashcardSeenIds: string[], checklists: object } }} input
 *   cards = ids των καρτών του μαθήματος, items = πλήθος γραμμών της λίστας ελέγχου
 */
export function unitDone({ courseId, cards, topics, progress }) {
  const lists = topics.filter((topic) => topic.items > 0)
  if (!cards.length && !lists.length) return false
  const seen = new Set(progress.flashcardSeenIds)
  return cards.every((id) => seen.has(toGlobalId(courseId, id))) && lists.every(({ id, items }) => {
    const checked = progress.checklists[id]?.items ?? []
    return Array.from({ length: items }, (_, i) => checked[i]).every((item) => item === true)
  })
}

/**
 * Ό,τι χρειάζεται για να μετρήσει μια εβδομάδα ως διαβασμένη: οι κάρτες και οι λίστες ελέγχου των θεμάτων της, χωρίς τις
 * σελίδες επανάληψης που δηλώνει το `exam`. Αυτές ανήκουν στις μέρες επανάληψης.
 * @param {{ exam: object, unitId: string, cards: { id: string }[], topics: { id: string, unit: string, lesson?: object }[] }} input
 */
export function unitRequirements({ exam, unitId, cards, topics }) {
  const own = topics.filter((topic) => topic.unit === unitId)
  const isReview = (topic) => topic.id === exam.finalReview || topic.id === exam.units[unitId].reviewTopic
  const reviewCards = new Set(own.filter(isReview).flatMap((topic) => topic.lesson?.flashcards ?? []))
  return {
    cards: cards.map((card) => card.id).filter((id) => !reviewCards.has(id)),
    topics: own.filter((topic) => !isReview(topic)).map((topic) => ({ id: topic.id, items: topic.lesson?.progressChecklist?.length ?? 0 })),
  }
}
