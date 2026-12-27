/**
 * Βοηθοί για το υλικό του PSD215. Μια πηγή γραμμένη ως αριθμοί («7–11») σημαίνει διαφάνειες της παρουσίασης της εβδομάδας·
 * οποιαδήποτε άλλη πηγή γράφεται ολόκληρη (docs/psd215-sources.md).
 */
import { deckSlideNumbers, slideNumbers, topicWriter } from '../../studyMaterial.js'

export { studyWeek } from '../../studyMaterial.js'

export const guide = (page) => `Οδηγός Μελέτης, σελ. ${page}`
export const live = (n) => `${n}η τηλεσυνάντηση`
/** Καθιερωμένη θεωρία εγχειριδίου, χωρίς διαφάνεια πίσω της: σε στοιχεία της 7ης εβδομάδας και σε λίγους ορισμούς της 13ης. */
export const BASIC = 'βασική θεωρία'

/** @returns {Function} γραφή θεμάτων για την εβδομάδα `week` με παρουσίαση `deck`, π.χ. ('w02', 'Παρουσίαση 2ης εβδομάδας') */
export const weekWriter = (week, deck) => {
  const cite = (source) => (slideNumbers(source).length ? `${deck}, διαφ. ${source}` : source)
  return topicWriter(`edu-${week}`, cite, cite, deckSlideNumbers(deck))
}
