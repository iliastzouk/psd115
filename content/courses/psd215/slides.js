/**
 * Διαφάνειες του PSD215: ένα ιδιωτικό PDF 259 σελίδων με τις παρουσιάσεις των εβδομάδων 2–6, 9, 10 και 13.
 * Ποιες διαφάνειες ανήκουν σε κάθε θέμα το λέει η πηγή του θέματος (units/). Η 7η εβδομάδα έχει δικό της PDF 31 σελίδων.
 */
import { weekDecks } from '../weekDecks.js'
import { weeks } from './units/index.js'

const COUNTS = { w02: 44, w03: 17, w04: 61, w05: 16, w06: 25, w09: 21, w10: 26, w13: 49 }

const main = weekDecks({
  key: 'psd215',
  courseLabel: 'PSD215',
  fileHint: 'PSD215 - όλες οι διαφάνειες.pdf',
  weeks: Object.entries(COUNTS).map(([week, count]) => ({ week, count, title: `Παρουσίαση ${Number(week.slice(1))}ης εβδομάδας · PSD215` })),
})

/** Ήρθε αργότερα: μένει σε δικό της PDF, ώστε το μεγάλο αρχείο να μη χρειάζεται νέα αποθήκευση. */
const late = weekDecks({
  key: 'psd215-w07',
  idPrefix: 'psd215',
  courseLabel: 'PSD215 · 7η εβδομάδα',
  fileHint: 'PSD215 - διαφάνειες 7ης εβδομάδας.pdf',
  weeks: [{ week: 'w07', count: 31, title: `Παρουσίαση 7ης εβδομάδας · PSD215` }],
})
const decks = { ...main.decks, ...late.decks }

/** Οι εγγραφές για το κοινό slideDeckRegistry. */
export const PSD215_DECKS = { ...main.registry, ...late.registry }

export const slides = {
  decks,
  byTopic: Object.fromEntries(Object.keys(decks).flatMap((week) => Object.entries(weeks[week].topics).map(([id, { slides: numbers }]) => [id, numbers]))),
}
