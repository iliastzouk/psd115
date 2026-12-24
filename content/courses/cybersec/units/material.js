/**
 * Βοηθοί για το υλικό της Ψηφιακής Ασφάλειας. Κάθε θέμα δηλώνει μία προεπιλεγμένη πηγή· όποιο στοιχείο στηρίζεται αλλού τη
 * γράφει στο τέλος του. Οι αριθμοί των στοιχείων γράφονται ρητά: δίνουν σταθερά ids (`cyb-u01-osi-c1`), όποια σειρά κι αν έχουν.
 */
import { materialFor } from '../../studyMaterial.js'

export { studyWeek } from '../../studyMaterial.js'

const cite = (source) => `(${source})`
const build = materialFor(cite)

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

/**
 * Ένα θέμα από σύντομες λίστες:
 * sections [αριθμός, τίτλος, κείμενο, πηγή?] · cards [αριθμός, ερώτηση, απάντηση, πηγή?] · quiz [αριθμός, ερώτηση, σωστό, [λάθος ×3],
 * εξήγηση, πηγή?] · open [αριθμός, ερώτηση, απάντηση, πηγή?] · traps [αριθμός, λάθος, σωστό].
 */
export function topic(unit, key, label, source, { sections, cards, quiz, open, traps, memory, checklist }) {
  const prefix = `cyb-${unit}-${key}`
  const category = { id: prefix, label }
  const make = build(category)
  return {
    category,
    source: `Πηγές: ${source}`,
    sections: sections.map(([n, title, body, from = source]) => ({ id: `${prefix}-s${n}`, title, body: `${body.trim()}\n\n${cite(from)}` })),
    flashcards: cards.map(([n, front, back, from = source]) => make.card(`${prefix}-c${n}`, front, back, from)),
    quizQuestions: quiz.map(([n, question, correct, wrong, explanation, from = source]) => make.mcq(`${prefix}-q${n}`, question, correct, wrong, explanation, from)),
    examQuestions: open.map(([n, question, answer, from = source]) => make.open(`${prefix}-e${n}`, question, `${answer.trim()}\n\n`, from)),
    traps: traps.map(([n, wrong, correct]) => ({ id: `${prefix}-t${n}`, wrong, correct })),
    memoryHackLines: memory,
    progressChecklist: checklist,
  }
}
