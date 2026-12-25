/**
 * Διαφάνειες του PSD215: ένα ιδιωτικό PDF 259 σελίδων με τις παρουσιάσεις των εβδομάδων 2–6, 9, 10 και 13.
 * Ποιες διαφάνειες ανήκουν σε κάθε θέμα το λέει η πηγή του θέματος (units/). Η 7η εβδομάδα δεν έχει παρουσίαση.
 */
import { weekDecks } from '../weekDecks.js'
import { weeks } from './units/index.js'

const COUNTS = { w02: 44, w03: 17, w04: 61, w05: 16, w06: 25, w09: 21, w10: 26, w13: 49 }

const { decks, registry } = weekDecks({
  key: 'psd215',
  courseLabel: 'PSD215',
  fileHint: 'PSD215 - όλες οι διαφάνειες.pdf',
  weeks: Object.entries(COUNTS).map(([week, count]) => ({ week, count, title: `Παρουσίαση ${Number(week.slice(1))}ης εβδομάδας · PSD215` })),
})

/** Οι εγγραφές για το κοινό slideDeckRegistry. */
export const PSD215_DECKS = registry

export const slides = {
  decks,
  byTopic: Object.fromEntries(Object.keys(COUNTS).flatMap((week) => Object.entries(weeks[week].topics).map(([id, { slides: numbers }]) => [id, numbers]))),
}
