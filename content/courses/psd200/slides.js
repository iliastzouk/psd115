/**
 * Διαφάνειες του PSD200: ένα ιδιωτικό PDF ανά εβδομάδα (το tagged PDF της πλατφόρμας) και ένα με τις σημειώσεις επανάληψης.
 * Ποιες διαφάνειες ανήκουν σε κάθε θέμα το λέει το ίδιο το θέμα (units/)· τα αρχεία δεν μπαίνουν στο repo.
 */
import { weekDecks } from '../weekDecks.js'
import { slideNumbers } from '../studyMaterial.js'
import { slideWeeks } from './units/slideWeeks.js'
import { reviews } from './review/index.js'

const COUNTS = { w02: 37, w04: 52, w05: 52, w06: 39, w07: 48, w08: 46, w09: 57, w10: 51, w11: 40, w12: 46 }

const weekly = Object.entries(COUNTS).map(([week, count]) => {
  const label = `${Number(week.slice(1))}ης εβδομάδας`
  return weekDecks({
    key: `psd200-${week}`,
    idPrefix: 'psd200',
    courseLabel: `PSD200 · ${label}`,
    fileHint: `το tagged PDF της ${label}`,
    weeks: [{ week, count, title: `Διαφάνειες ${label} · PSD200` }],
  })
})

const review = weekDecks({
  key: 'psd200-review',
  idPrefix: 'psd200',
  courseLabel: 'PSD200 · επανάληψη',
  fileHint: 'οι σημειώσεις επανάληψης της διδάσκουσας',
  weeks: [{ week: 'review', count: 125, title: 'Σημειώσεις επανάληψης · PSD200' }],
})

/** Οι εγγραφές για το κοινό slideDeckRegistry. */
export const PSD200_DECKS = {
  psd200Week1: {
    bodies: {},
    totalSlides: 41,
    deckToPdfPage: (n) => n,
    headerTitle: 'Διαφάνειες 1ης εβδομάδας · PSD200',
    ariaLabel: 'Ιδιωτικές διαφάνειες PSD200',
    privateDeck: { key: 'psd200-w01', totalPages: 41, courseLabel: 'PSD200', fileHint: 'το tagged PDF της 1ης εβδομάδας' },
  },
  ...Object.assign({}, ...weekly.map(({ registry }) => registry)),
  ...review.registry,
}

/** Οι σημειώσεις επανάληψης είναι δεύτερο αρχείο μέσα στην εβδομάδα τους. */
const reviewSlides = Object.fromEntries(Object.entries(reviews).map(([topicId, { pages }]) => [topicId, slideNumbers(pages)]))

/** Οι διαφάνειες του θέματος μαζί με όσες επικαλείται η θεωρία, μια κάρτα ή μια ερώτηση κουίζ: «(Διαφάνειες 9–10)». */
function shownSlides({ slides, sections, flashcards, quizQuestions }) {
  const texts = [...sections.map(({ body }) => body), ...flashcards.map(({ back }) => back), ...quizQuestions.map(({ explanation }) => explanation)]
  const cited = texts.flatMap((text) => slideNumbers(/\(Διαφάνει(?:α|ες) (\d+(?:[–, ]+\d+)*)[^()]*\)\s*$/.exec(text)?.[1] ?? ''))
  return [...new Set([...slides, ...cited])].sort((a, b) => a - b)
}

/** @param {Record<string, number[]>} week1  διαφάνειες των θεμάτων της 1ης εβδομάδας */
export const slidesWith = (week1) => ({
  decks: Object.assign({ w01: 'psd200Week1' }, ...weekly.map(({ decks }) => decks)),
  byTopic: {
    ...week1,
    ...Object.assign({}, ...Object.values(slideWeeks).map(({ topics }) => Object.fromEntries(Object.entries(topics).map(([id, topic]) => [id, shownSlides(topic)])))),
    ...reviewSlides,
  },
  topicDecks: Object.fromEntries(Object.keys(reviewSlides).map((topicId) => [topicId, review.decks.review])),
})
