/**
 * Διαφάνειες του PSD125: ένα ιδιωτικό PDF με τις παρουσιάσεις των εβδομάδων 1, 2 και 4–13. Όπου υπάρχει και συμπληρωματική
 * παρουσίαση, μπαίνει αμέσως μετά την κύρια. Η 3η εβδομάδα έχει δικό της PDF 20 σελίδων (docs/psd125-sources.md).
 * Ποιες διαφάνειες ανήκουν σε κάθε θέμα το λέει η πηγή του θέματος (units/).
 */
import { weekDecks } from '../weekDecks.js'
import { weeks } from './units/index.js'

const COUNTS = { w01: 17, w02: 27, w04: 19 + 9, w05: 17 + 8, w06: 17 + 6, w07: 14 + 14, w08: 23 + 6, w09: 16, w10: 23, w11: 35, w12: 23 + 7, w13: 25 }

const main = weekDecks({
  key: 'psd125',
  courseLabel: 'PSD125',
  fileHint: 'PSD125 - όλες οι διαφάνειες.pdf',
  weeks: Object.entries(COUNTS).map(([week, count]) => ({ week, count, title: `Διαφάνειες ${Number(week.slice(1))}ης εβδομάδας · PSD125` })),
})

/** Ήρθε αργότερα: μένει σε δικό της PDF, ώστε το μεγάλο αρχείο να μη χρειάζεται νέα αποθήκευση. */
const late = weekDecks({
  key: 'psd125-w03',
  idPrefix: 'psd125',
  courseLabel: 'PSD125 · 3η εβδομάδα',
  fileHint: 'PSD125 - διαφάνειες 3ης εβδομάδας.pdf',
  weeks: [{ week: 'w03', count: 20, title: `Διαφάνειες 3ης εβδομάδας · PSD125` }],
})
const decks = { ...main.decks, ...late.decks }

/** Το θέμα της 1ης εβδομάδας που στηρίζεται μόνο στον Οδηγό Μελέτης δείχνει τις σελίδες του Οδηγού. */
const guide = weekDecks({
  key: 'psd125-guide',
  idPrefix: 'psd125',
  courseLabel: 'PSD125 · Οδηγός Μελέτης',
  fileHint: 'ο Οδηγός Μελέτης του PSD125',
  weeks: [{ week: 'guide', count: 57, title: 'Οδηγός Μελέτης · PSD125' }],
})

/** Οι εγγραφές για το κοινό slideDeckRegistry. */
export const PSD125_DECKS = { ...main.registry, ...late.registry, ...guide.registry }

export const slides = {
  decks,
  byTopic: {
    ...Object.fromEntries(Object.values(weeks).flatMap(({ topics }) => Object.entries(topics).filter(([, { slides: numbers }]) => numbers.length).map(([id, { slides: numbers }]) => [id, numbers]))),
    'soc-roles-theory': [7, 8],
  },
  topicDecks: { 'soc-roles-theory': guide.decks.guide },
}
