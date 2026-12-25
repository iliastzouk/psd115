/**
 * Βοηθοί για το υλικό της Ψηφιακής Ασφάλειας. Κάθε θέμα δηλώνει μία προεπιλεγμένη πηγή· όποιο στοιχείο στηρίζεται αλλού τη
 * γράφει στο τέλος του. Οι αριθμοί των στοιχείων γράφονται ρητά: δίνουν σταθερά ids (`cyb-u01-osi-c1`), όποια σειρά κι αν έχουν.
 */
import { topicWriter } from '../../studyMaterial.js'

export { studyWeek } from '../../studyMaterial.js'

/** Γνώση εγχειριδίου, χωρίς συγκεκριμένο έγγραφο πίσω της (docs/cybersec-sources.md). */
export const BASIC = 'βασική θεωρία'
export const nist = (n) => `NIST SP 800-${n}`
export const rfc = (...n) => (n.length > 1 ? `RFC ${n.slice(0, -1).join(', ')} και ${n.at(-1)}` : `RFC ${n[0]}`)
const articles = (a) => `${/^\d+[Α-Ω]?(?:\([^)]*\))?$/.test(String(a)) ? 'άρθρο' : 'άρθρα'} ${a}`
export const nis2 = (a) => `Οδηγία NIS2, ${articles(a)}`
export const law = (a) => `Ν. 89(Ι)/2020, ${articles(a)}`
export const kdp = (rule) => `Κ.Δ.Π. 281/2026${rule ? `, ${rule}` : ''}`
export const csa = (a) => `Κανονισμός 2019/881, ${articles(a)}`
export const eucc = (a) => `Κανονισμός 2024/482 (EUCC), ${articles(a)}`

const cite = (source) => source

/** Ένα θέμα της ενότητας `unit` (μορφή: studyMaterial.js → topicWriter). */
export const topic = (unit, ...rest) => topicWriter(`cyb-${unit}`, cite, (source) => `Πηγές: ${source}`)(...rest)
