/** Κείμενα για την εξεταστέα ύλη, τη μορφή της εξέτασης και τις ημερομηνίες του προγράμματος (pure). */
import { mockCounts } from '../core/study/mockExam.js'

const dateFormat = new Intl.DateTimeFormat('el-GR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
const longDateFormat = new Intl.DateTimeFormat('el-GR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

/** YYYY-MM-DD → «Τετ 20 Ιαν» ή «Τετάρτη 20 Ιανουαρίου»· χωρίς μετατροπή ζώνης ώρας. */
export const shortDate = (date) => dateFormat.format(new Date(`${date}T00:00:00Z`)).replace(',', '')
export const longDate = (date) => longDateFormat.format(new Date(`${date}T00:00:00Z`)).replace(',', '')
export const examTime = (time) => (time ? time.replace('-', '–') : null)
/** Όσο η ημερομηνία δεν είναι γνωστή: ως πότε μετρά το πρόγραμμα. */
export const unknownDateText = (exam, status) => `Η ημερομηνία της εξέτασης δεν έχει καταχωριστεί ακόμα.${status === 'plan' ? ` Το πρόγραμμα μετρά ως την πρώτη πιθανή μέρα, ${longDate(exam.earliestDate)}.` : ''}`
export const daysText = (n) => (n === 1 ? '1 ημέρα' : `${n} ημέρες`)

/** Κατάσταση υλικού μιας εβδομάδας. Χωρίς δηλωμένη εξεταστέα ύλη: «Διαθέσιμο», όπως πριν. */
export function unitMaterialLabel(entry) {
  if (!entry) return 'Διαθέσιμο'
  if (entry.scope === 'out') return 'Εκτός ύλης εξέτασης'
  return entry.material === 'full' ? 'Πλήρες υλικό' : 'Βασικά σημεία, χωρίς διαφάνειες'
}

const joinAnd = (parts) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} και ${parts.at(-1)}` : parts[0])
const minutesText = (n) => (n === 1 ? '1 λεπτό' : `${n} λεπτά`)

/** Η μορφή της εξέτασης όπως έχει ανακοινωθεί. Με `mock` είναι γνωστά μόνο τα είδη και ο χρόνος, όχι τα πλήθη. */
export function examFormatText(exam) {
  if (exam.formatAnnounced === false) return `Η μορφή δεν έχει ανακοινωθεί${exam.closedNotes ? '. Κλειστές σημειώσεις' : ''}.`
  const kinds = ['Πολλαπλής επιλογής', ...(mockCounts(exam).tf ? ['Σωστό/Λάθος'] : [])]
  const open = exam.mock ? 'ανοιχτές ερωτήσεις' : `${exam.openQuestions} ανοιχτές ερωτήσεις`
  const minutes = exam.mock?.minutes ? `, σε ${minutesText(exam.mock.minutes)}` : ''
  return `${joinAnd([...kinds, open])}${minutes}${exam.closedNotes ? ', με κλειστές σημειώσεις' : ''}.`
}

/** Τι έχει η προσομοίωση και τι από αυτά είναι δική μας επιλογή. */
export function mockIntroLines(exam) {
  const { mcq, tf } = mockCounts(exam)
  const parts = [`${mcq} πολλαπλής επιλογής`, ...(tf ? [`${tf} Σωστό/Λάθος`] : []), `${exam.openQuestions} ανοιχτές ερωτήσεις`]
  const note = exam.formatAnnounced === false
    ? 'Η μορφή της εξέτασης δεν έχει ανακοινωθεί. Τα είδη και τα πλήθη των ερωτήσεων εδώ είναι δική μας επιλογή.'
    : exam.mock
      ? 'Έχουν ανακοινωθεί τα είδη των ερωτήσεων, όχι τα πλήθη τους. Τα πλήθη εδώ είναι δική μας επιλογή.'
      : 'Η μορφή ακολουθεί την ανακοίνωση. Τα πλήθη των κλειστών ερωτήσεων είναι δική μας επιλογή, γιατί δεν έχουν ανακοινωθεί.'
  return [
    `${joinAnd(parts)}, μόνο από την εξεταστέα ύλη. Οι απαντήσεις φαίνονται αφού υποβάλεις.`,
    note,
    ...(exam.mock?.minutes ? [`Έχεις ${minutesText(exam.mock.minutes)}, όσα και στην εξέταση. Το ρολόι ξεκινά μόλις πατήσεις «Έναρξη».`] : []),
  ]
}

/** Χρόνος που απομένει σε λεπτά και δευτερόλεπτα· ποτέ αρνητικός. */
export function clockText(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/** Οι ειδοποιήσεις του ρολογιού, όπως στην αίθουσα: 10 λεπτά και 1 λεπτό πριν, και στη λήξη. Αλλιώς κενό. */
export function clockNotice(ms) {
  if (ms <= 0) return 'Ο χρόνος τελείωσε. Πάτησε «Υποβολή» για να δεις τις απαντήσεις.'
  if (ms <= 60_000) return 'Απομένει λιγότερο από 1 λεπτό.'
  if (ms <= 600_000) return 'Απομένουν λιγότερα από 10 λεπτά.'
  return ''
}
