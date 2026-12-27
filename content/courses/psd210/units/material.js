/**
 * Βοηθοί για το υλικό του PSD210. Μια πηγή γραμμένη ως αριθμοί («7–11») σημαίνει διαφάνειες της παρουσίασης της εβδομάδας·
 * οποιαδήποτε άλλη πηγή γράφεται ολόκληρη (docs/psd210-sources.md).
 */
import { deckSlideNumbers, slideNumbers, topicWriter } from '../../studyMaterial.js'

export { studyWeek } from '../../studyMaterial.js'

export const guide = (page) => `Οδηγός Μελέτης, σελ. ${page}`
/** Καθιερωμένη θεωρία εγχειριδίου, χωρίς διαφάνεια ή Οδηγό πίσω της. */
export const BASIC = 'βασική θεωρία'

/** @returns {Function} γραφή θεμάτων για την εβδομάδα `week` με παρουσίαση `deck`, π.χ. ('w02', 'Παρουσίαση 2ης εβδομάδας') */
export const weekWriter = (week, deck) => {
  const cite = (source) => (slideNumbers(source).length ? `${deck}, διαφ. ${source}` : source)
  return topicWriter(`per-${week}`, cite, cite, deckSlideNumbers(deck))
}
