/** Κείμενα για την εξεταστέα ύλη και τις ημερομηνίες του προγράμματος (pure). */
const dateFormat = new Intl.DateTimeFormat('el-GR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
const longDateFormat = new Intl.DateTimeFormat('el-GR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

/** YYYY-MM-DD → «Τετ 20 Ιαν» ή «Τετάρτη 20 Ιανουαρίου»· χωρίς μετατροπή ζώνης ώρας. */
export const shortDate = (date) => dateFormat.format(new Date(`${date}T00:00:00Z`)).replace(',', '')
export const longDate = (date) => longDateFormat.format(new Date(`${date}T00:00:00Z`)).replace(',', '')
export const examTime = (time) => (time ? time.replace('-', '–') : null)
export const daysText = (n) => (n === 1 ? '1 ημέρα' : `${n} ημέρες`)

/** Κατάσταση υλικού μιας εβδομάδας. Χωρίς δηλωμένη εξεταστέα ύλη: «Διαθέσιμο», όπως πριν. */
export function unitMaterialLabel(entry) {
  if (!entry) return 'Διαθέσιμο'
  if (entry.scope === 'out') return 'Εκτός ύλης εξέτασης'
  return entry.material === 'full' ? 'Πλήρες υλικό' : 'Βασικά σημεία, χωρίς διαφάνειες'
}
