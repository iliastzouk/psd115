/**
 * Διαφάνειες του PSD125: ένα ιδιωτικό PDF με τις παρουσιάσεις των 12 εβδομάδων που έχουμε ως αρχείο. Όπου υπάρχει και συμπληρωματική
 * παρουσίαση, μπαίνει αμέσως μετά την κύρια. Η 3η εβδομάδα λείπει (docs/psd125-sources.md).
 * Ποιες διαφάνειες ανήκουν σε κάθε θέμα το λέει η πηγή του θέματος (units/).
 */
import { weekDecks } from '../weekDecks.js'
import { weeks } from './units/index.js'

const COUNTS = { w01: 17, w02: 27, w04: 19 + 9, w05: 17 + 8, w06: 17 + 6, w07: 14 + 14, w08: 23 + 6, w09: 16, w10: 23, w11: 35, w12: 23 + 7, w13: 25 }

const { decks, registry } = weekDecks({
  key: 'psd125',
  courseLabel: 'PSD125',
  fileHint: 'PSD125 - όλες οι διαφάνειες.pdf',
  weeks: Object.entries(COUNTS).map(([week, count]) => ({ week, count, title: `Διαφάνειες ${Number(week.slice(1))}ης εβδομάδας · PSD125` })),
})

/** Οι εγγραφές για το κοινό slideDeckRegistry. */
export const PSD125_DECKS = registry

export const slides = {
  decks,
  byTopic: Object.fromEntries(Object.values(weeks).flatMap(({ topics }) => Object.entries(topics).filter(([, { slides: numbers }]) => numbers.length).map(([id, { slides: numbers }]) => [id, numbers]))),
}
