/**
 * Πρόγραμμα ημερών ως την τελική εξέταση (pure). Υπολογίζεται κάθε φορά από τη σημερινή ημερομηνία και τις εβδομάδες που
 * έχουν ήδη διαβαστεί: αν χαθεί μια μέρα, ό,τι λείπει ξαναμοιράζεται. Τίποτα δεν αποθηκεύεται.
 *
 *  1. Μελέτη: οι αδιάβαστες εβδομάδες, στη σειρά, απλωμένες ως την τελική ευθεία.
 *  2. Επανάληψη: κάθε μέρα οι εβδομάδες με τις λιγότερες επαναλήψεις και, σε ισοπαλία, όσες έχουν να επαναληφθούν
 *     περισσότερο (διάστημα τουλάχιστον 2 ημερών).
 *  3. Τελική ευθεία (το πολύ 8 μέρες): προσομοιώσεις και επαναλήψεις, χωρίς νέα ύλη. Παραμονή: μόνο λάθη.
 *     Μία προσομοίωση γίνεται πάντα δύο μέρες πριν, ακόμα κι αν μένει αδιάβαστη ύλη.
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
 * @param {{ today: string, examDate: string | null, units: { id: string, done: boolean }[] }} input  units εντός ύλης, στη σειρά
 * @returns {{ status: 'plan' | 'exam-day' | 'past' | 'no-date', daysLeft: number | null,
 *   days: { date: string, daysLeft: number, tasks: { type: 'learn' | 'review' | 'mock' | 'wrap-up', unitId?: string }[] }[] }}
 */
export function buildStudyPlan({ today, examDate, units }) {
  if (!examDate) return { status: 'no-date', daysLeft: null, days: [] }
  const daysLeft = daysBetween(today, examDate)
  if (daysLeft <= 0) return { status: daysLeft === 0 ? 'exam-day' : 'past', daysLeft, days: [] }

  const pending = units.filter((unit) => !unit.done)
  const finalDays = Math.min(MAX_FINAL_DAYS, Math.floor(daysLeft / 3))
  const learnDays = daysLeft - finalDays
  const learnOn = pending.map((_, i) => Math.floor((i * learnDays) / pending.length))

  // Πότε ξαναπέρασε κάθε διαβασμένη εβδομάδα δεν αποθηκεύεται: η αφετηρία μετακινείται κάθε μέρα, ώστε να εναλλάσσονται.
  const known = new Map()
  const done = units.filter((unit) => unit.done)
  done.forEach((unit, i) => known.set(unit.id, { last: -MIN_GAP - ((done.length - i + (daysLeft % done.length)) % done.length), times: 1 }))

  const days = Array.from({ length: daysLeft }, (_, day) => {
    const left = daysLeft - day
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
    return { date: addDays(today, day), daysLeft: left, tasks }
  })
  return { status: 'plan', daysLeft, days }
}
