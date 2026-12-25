/**
 * Τι είχε γίνει και πότε, ανά unit, από τις ώρες που κρατά ήδη η πρόοδος (pure, μόνο ανάγνωση). Το κοινό πρόγραμμα
 * υπολογίζεται από την κατάσταση στην αρχή της ημέρας: έτσι η λίστα του «σήμερα» μένει ίδια όσο προχωρά η μελέτη.
 *
 * history = `service.history(courseId)`: { events: { item, kind, t }[], checklists: { [topicId]: t } } | null
 */
import { localDate } from './studyPlan.js'

/** Με λιγότερες κάρτες ή ερωτήσεις σε μια μέρα (π.χ. από μια προσομοίωση) η unit δεν μετρά ως διαβασμένη εκείνη τη μέρα. */
const MIN_ITEMS_A_DAY = 5

/** Η αρχή μιας ημέρας στο ρολόι του χρήστη, σε ms. */
export const startOfDay = (date) => {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day).getTime()
}

/** Κάρτες και λίστες ελέγχου όπως ήταν πριν από την ημέρα `date`. Λίστα που άλλαξε από τότε δεν μετρά. */
export function progressBefore({ history, progress, date }) {
  if (!history) return progress
  const limit = startOfDay(date)
  return {
    flashcardSeenIds: history.events.filter((event) => event.kind === 'flip' && event.t < limit).map((event) => event.item),
    checklists: Object.fromEntries(Object.entries(progress.checklists).filter(([topicId]) => history.checklists[topicId] < limit)),
  }
}

/** Οι μέρες που ανοίχτηκε κάθε unit, με σειρά. `unitOf`: global id κάρτας ή ερώτησης → id της unit ή undefined. */
export function unitDays(history, unitOf) {
  const counts = {}
  for (const { item, t } of history?.events ?? []) {
    const unit = unitOf(item)
    if (!unit) continue
    const date = localDate(new Date(t))
    counts[unit] ??= {}
    counts[unit][date] = (counts[unit][date] ?? 0) + 1
  }
  return Object.fromEntries(Object.entries(counts).map(([unit, days]) => [unit, Object.keys(days).filter((date) => days[date] >= MIN_ITEMS_A_DAY).sort()]))
}
