/**
 * Διαφάνειες του PSD210: ένα ιδιωτικό PDF 398 σελίδων με τις παρουσιάσεις και των 13 εβδομάδων.
 * Ποιες διαφάνειες ανήκουν σε κάθε θέμα το λέει η πηγή του θέματος (units/).
 */
import { weekDecks } from '../weekDecks.js'
import { weeks } from './units/index.js'

const COUNTS = { w01: 25, w02: 26, w03: 25, w04: 43, w05: 25, w06: 50, w07: 27, w08: 38, w09: 23, w10: 34, w11: 35, w12: 32, w13: 15 }

const { decks, registry } = weekDecks({
  key: 'psd210',
  courseLabel: 'PSD210',
  fileHint: 'PSD210 - όλες οι διαφάνειες.pdf',
  weeks: Object.entries(COUNTS).map(([week, count]) => ({ week, count, title: `Παρουσίαση ${Number(week.slice(1))}ης εβδομάδας · PSD210` })),
})

/** Οι εγγραφές για το κοινό slideDeckRegistry. */
export const PSD210_DECKS = registry

export const slides = {
  decks,
  byTopic: Object.fromEntries(Object.values(weeks).flatMap(({ topics }) => Object.entries(topics).map(([id, { slides: numbers }]) => [id, numbers]))),
}
