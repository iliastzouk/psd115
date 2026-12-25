/**
 * Βοηθοί για το υλικό του PSD125. Μερικές εβδομάδες έχουν κύρια και συμπληρωματική παρουσίαση, που μπαίνουν η μία μετά την άλλη
 * στις διαφάνειες της εβδομάδας. Πηγή «7–11» = κύρια παρουσίαση· «+2–4» = συμπληρωματική· «7–9 +2» = και οι δύο.
 * Οποιαδήποτε άλλη πηγή γράφεται ολόκληρη (docs/psd125-sources.md).
 */
import { slideNumbers, topicWriter } from '../../studyMaterial.js'

export { studyWeek } from '../../studyMaterial.js'

export const guide = (page) => `Οδηγός Μελέτης, σελ. ${page}`
/** Καθιερωμένη θεωρία εγχειριδίου, χωρίς διαφάνεια ή Οδηγό πίσω της. */
export const BASIC = 'βασική θεωρία'

const split = (source) => {
  const match = /^([\d–, ]*?) ?(?:\+([\d–, ]+))?$/.exec(String(source))
  return match ? { main: match[1], extra: match[2] ?? '' } : null
}

/**
 * @param {string} week  π.χ. 'w05'
 * @param {{ deck: string, count: number, extra?: string, noSlides?: boolean }} config  deck / extra = πώς γράφονται οι δύο παρουσιάσεις,
 *  count = διαφάνειες της κύριας, noSlides = το αρχείο δεν υπάρχει στο ιδιωτικό PDF
 */
export function weekWriter(week, { deck, count, extra, noSlides = false }) {
  const cite = (source) => {
    const parts = split(source)
    if (!parts) return source
    if (parts.extra && !extra) throw new Error(`${week}: δεν έχει συμπληρωματική παρουσίαση («${source}»)`)
    return [parts.main && `${deck}, διαφ. ${parts.main}`, parts.extra && `${extra}, διαφ. ${parts.extra}`].filter(Boolean).join('· ')
  }
  const write = topicWriter(`soc-${week}`, cite)
  return (key, label, source, parts) => {
    const numbers = noSlides ? null : split(source)
    return { ...write(key, label, source, parts), slides: numbers ? [...slideNumbers(numbers.main), ...slideNumbers(numbers.extra).map((n) => n + count)] : [] }
  }
}
