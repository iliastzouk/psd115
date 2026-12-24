/**
 * Πρόγραμμα ημερών ως την τελική εξέταση (pure). Υπολογίζεται κάθε φορά από τη σημερινή ημερομηνία και τις εβδομάδες που
 * έχουν ήδη διαβαστεί: αν χαθεί μια μέρα, ό,τι λείπει ξαναμοιράζεται. Τίποτα δεν αποθηκεύεται.
 *
 *  1. Μελέτη: οι αδιάβαστες εβδομάδες, στη σειρά, απλωμένες ως την τελική ευθεία.
 *  2. Επανάληψη: κάθε μέρα οι εβδομάδες με τις λιγότερες επαναλήψεις και, σε ισοπαλία, όσες έχουν να επαναληφθούν
 *     περισσότερο (διάστημα τουλάχιστον 2 ημερών).
 *  3. Τελική ευθεία (το πολύ 8 μέρες): προσομοιώσεις και επαναλήψεις, χωρίς νέα ύλη. Παραμονή: μόνο λάθη.
 *     Μία προσομοίωση γίνεται πάντα δύο μέρες πριν, ακόμα κι αν μένει αδιάβαστη ύλη.
 *  4. Δεσμευμένες μέρες (παραμονή και ημέρα εξέτασης άλλου μαθήματος που προηγείται): καμία εργασία εδώ. Το πρόγραμμα
 *     τελειώνει πριν από αυτές, σαν να μην υπάρχουν στο ημερολόγιο.
 *
 * Ημερομηνίες: κείμενο YYYY-MM-DD, χωρίς ώρα και ζώνη ώρας.
 */
import { toGlobalId } from '../academic/ids.js'

const DAY = 86400000
const MAX_FINAL_DAYS = 8
const MOCK_DAYS_LEFT = [7, 4, 2]
const MIN_GAP = 2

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

/**
 * @param {{ today: string, examDate: string | null, units: { id: string, done: boolean }[],
 *   reserved?: { date: string, courseId: string }[] }} input  units εντός ύλης, στη σειρά· reserved = μέρες άλλων εξετάσεων
 * @returns {{ status: 'plan' | 'exam-day' | 'past' | 'no-date', daysLeft: number | null,
 *   days: { date: string, daysLeft: number, tasks: { type: 'learn' | 'review' | 'mock' | 'wrap-up' | 'other-exam', unitId?: string, courseId?: string }[] }[] }}
 */
export function buildStudyPlan({ today, examDate, units, reserved = [] }) {
  if (!examDate) return { status: 'no-date', daysLeft: null, days: [] }
  const daysLeft = daysBetween(today, examDate)
  if (daysLeft <= 0) return { status: daysLeft === 0 ? 'exam-day' : 'past', daysLeft, days: [] }

  const pending = units.filter((unit) => !unit.done)
  const calendar = Array.from({ length: daysLeft }, (_, i) => addDays(today, i))
  const otherExam = new Map(reserved.map(({ date, courseId }) => [date, courseId]))
  const free = calendar.filter((date) => !otherExam.has(date))
  if (!free.length) free.push(...calendar) // Μόνο δεσμευμένες μέρες: η ύλη έχει προτεραιότητα από το κενό πρόγραμμα.
  const total = free.length
  const finalDays = Math.min(MAX_FINAL_DAYS, Math.floor(total / 3))
  const learnDays = total - finalDays
  const learnOn = pending.map((_, i) => Math.floor((i * learnDays) / pending.length))

  // Πότε ξαναπέρασε κάθε διαβασμένη εβδομάδα δεν αποθηκεύεται: η αφετηρία μετακινείται κάθε μέρα, ώστε να εναλλάσσονται.
  const known = new Map()
  const done = units.filter((unit) => unit.done)
  done.forEach((unit, i) => known.set(unit.id, { last: -MIN_GAP - ((done.length - i + (total % done.length)) % done.length), times: 1 }))

  const planned = new Map(free.map((date, day) => {
    const left = total - day
    const tasks = pending.filter((_unit, i) => learnOn[i] === day).map((unit) => ({ type: 'learn', unitId: unit.id }))
    if (left === 1) tasks.push({ type: 'wrap-up' })
    else {
      const mock = MOCK_DAYS_LEFT.includes(left) && (day >= learnDays || left === 2)
      if (mock) tasks.push({ type: 'mock' })
      const reviews = [...known]
        .filter(([, unit]) => day - unit.last >= MIN_GAP)
        .sort(([, a], [, b]) => a.times - b.times || a.last - b.last)
        .slice(0, tasks.length ? 1 : day >= learnDays ? 3 : 2)
      for (const [unitId, unit] of reviews) {
        tasks.push({ type: 'review', unitId })
        known.set(unitId, { last: day, times: unit.times + 1 })
      }
    }
    for (const task of tasks) if (task.type === 'learn') known.set(task.unitId, { last: day, times: 0 })
    return [date, tasks]
  }))
  const days = calendar.map((date, i) => ({ date, daysLeft: daysLeft - i, tasks: planned.get(date) ?? [{ type: 'other-exam', courseId: otherExam.get(date) }] }))
  return { status: 'plan', daysLeft, days }
}
