/**
 * Βοηθοί για το υλικό των εβδομάδων του PSD200. Πηγή: η θέση της διαφάνειας στο αρχείο της παρουσίασης ή, με κείμενο,
 * η σελίδα του Οδηγού και η διαφάνεια της τηλεσυνάντησης.
 */
import { materialFor, studyWeek } from '../../studyMaterial.js'

/** 9 → «(Διαφάνεια 9)» · '9–10' → «(Διαφάνειες 9–10)» · κείμενο (π.χ. σελίδα του Οδηγού) → όπως είναι. */
const slideRef = (source) => {
  if (Number.isInteger(source)) return `(Διαφάνεια ${source})`
  return /^[\d–, ]+$/.test(source) ? `(Διαφάνειες ${source})` : `(${source})`
}

export const slideMaterial = materialFor(slideRef)
/** Εβδομάδα από παρουσίαση: κάθε topic κρατά μαζί τις διαφάνειες, τη θεωρία και το υλικό του. */
export const slideWeek = studyWeek
