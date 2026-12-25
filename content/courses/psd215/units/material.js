/**
 * Βοηθοί για το υλικό του PSD215. Μια πηγή γραμμένη ως αριθμοί («7–11») σημαίνει διαφάνειες της παρουσίασης της εβδομάδας·
 * οποιαδήποτε άλλη πηγή γράφεται ολόκληρη (docs/psd215-sources.md).
 */
import { slideNumbers, topicWriter } from '../../studyMaterial.js'

export { studyWeek } from '../../studyMaterial.js'

export const guide = (page) => `Οδηγός Μελέτης, σελ. ${page}`
export const live = (n) => `${n}η τηλεσυνάντηση`
/** Καθιερωμένη θεωρία εγχειριδίου, χωρίς διαφάνεια πίσω της: στην 7η εβδομάδα, που της λείπει η παρουσίαση, και σε λίγους ορισμούς της 13ης. */
export const BASIC = 'βασική θεωρία'

/** @returns {Function} γραφή θεμάτων για την εβδομάδα `week` με παρουσίαση `deck`, π.χ. ('w02', 'Παρουσίαση 2ης εβδομάδας') */
export const weekWriter = (week, deck) => topicWriter(`edu-${week}`, (source) => (slideNumbers(source).length ? `${deck}, διαφ. ${source}` : source))
