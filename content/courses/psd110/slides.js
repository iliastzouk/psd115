/**
 * Διαφάνειες του PSD110: ένα ιδιωτικό PDF 36 σελίδων με τις σημειώσεις του κεφ. 1 και τις παρουσιάσεις
 * των κεφ. 2, 4–10 και 12, με τη σειρά των εβδομάδων. Εδώ υπάρχει μόνο η αντιστοίχιση αριθμών· τα αρχεία
 * δεν μπαίνουν στο repo (docs/PSD200_PRIVATE_ACCESS_SETUP.md). Οι αριθμοί μετρούν μέσα στην κάθε παρουσίαση.
 */
import { weekDecks } from '../weekDecks.js'

const WEEKS = Object.freeze({
  w01: {
    count: 2,
    label: 'Σημειώσεις κεφ. 1',
    page: 'σελ.',
    topics: {
      'ethics-minimum-conception': [1, 2],
      'ethics-baby-theresa': [1],
      'ethics-jodie-mary': [1, 2],
      'ethics-tracy-latimer': [2],
      'ethics-reason-impartiality': [2],
    },
  },
  w02: {
    count: 3,
    label: 'Παρουσίαση κεφ. 2',
    topics: {
      'ethics-cultural-relativism': [1],
      'ethics-cultural-differences-argument': [1, 2],
      'ethics-shared-values': [2, 3],
      'ethics-judging-practices': [3],
    },
  },
  w03: {
    count: 4,
    label: 'Παρουσίαση κεφ. 4',
    topics: { 'ethics-divine-command': [1, 2], 'ethics-natural-law': [3], 'ethics-religion-issues': [4] },
  },
  w04: {
    count: 4,
    label: 'Παρουσίαση κεφ. 5',
    topics: {
      'ethics-psychological-egoism': [1, 2],
      'ethics-egoism-arguments-for': [3],
      'ethics-egoism-arguments-against': [4],
    },
  },
  w05: {
    count: 4,
    label: 'Παρουσίαση κεφ. 6',
    topics: { 'ethics-state-of-nature': [1], 'ethics-prisoners-dilemma': [2], 'ethics-social-contract': [3, 4] },
  },
  w06: {
    count: 4,
    label: 'Παρουσίαση κεφ. 7',
    topics: {
      'ethics-utility-principle': [1],
      'ethics-euthanasia-marijuana': [2, 3],
      'ethics-utilitarianism-animals': [4],
    },
  },
  w07: {
    count: 4,
    label: 'Παρουσίαση κεφ. 8',
    topics: {
      'ethics-utilitarianism-propositions': [1, 2],
      'ethics-utilitarianism-critique': [2, 3],
      'ethics-utilitarianism-defence': [4],
    },
  },
  w08: {
    count: 4,
    label: 'Παρουσίαση κεφ. 9',
    topics: { 'ethics-categorical-imperative': [1, 2], 'ethics-kant-lying-rules': [3, 4] },
  },
  w09: {
    count: 4,
    label: 'Παρουσίαση κεφ. 10',
    topics: { 'ethics-respect-persons': [1], 'ethics-punishment-theories': [2, 3, 4] },
  },
  w12: {
    count: 3,
    label: 'Παρουσίαση κεφ. 12',
    topics: { 'ethics-virtue-aristotle': [1, 2], 'ethics-virtue-pros-cons': [3] },
  },
})

const { decks, registry, totalPages } = weekDecks({
  key: 'psd110',
  courseLabel: 'PSD110',
  fileHint: 'PSD110 - όλες οι διαφάνειες.pdf',
  weeks: Object.entries(WEEKS).map(([week, { count, label }]) => ({ week, count, title: `${label} · ${Number(week.slice(1))}η εβδομάδα` })),
})

export const TOTAL_PAGES = totalPages

/** Ο Κώδικας Δεοντολογίας του ΣΨΚ, δικό του PDF: σε ποιες σελίδες είναι τα άρθρα κάθε θέματος. */
const code = weekDecks({
  key: 'psd110-code',
  idPrefix: 'psd110',
  courseLabel: 'PSD110 · Κώδικας ΣΨΚ',
  fileHint: 'PSD110 - Κώδικας Δεοντολογίας ΣΨΚ.pdf',
  weeks: [{ week: 'code', count: 17, title: 'Κώδικας Δεοντολογίας ΣΨΚ · PSD110' }],
})
const CODE_PAGES = {
  'ethics-code-duties': [3, 4, 5],
  'ethics-code-sanctions': [16, 17],
  'ethics-confidentiality': [5, 6],
  'ethics-client-welfare': [6, 7],
  'ethics-professional-practice': [8, 9, 10, 11, 12, 15, 16],
  'ethics-research-tests': [12, 13, 14, 15],
}

/** Οι εγγραφές για το κοινό slideDeckRegistry. */
export const PSD110_DECKS = { ...registry, ...code.registry }

export const slides = {
  decks,
  byTopic: Object.assign({}, ...Object.values(WEEKS).map((week) => week.topics), CODE_PAGES),
  topicDecks: Object.fromEntries(Object.keys(CODE_PAGES).map((topicId) => [topicId, code.decks.code])),
}

/** «διαφ. 2–4» για τη γραμμή πηγής ενός θέματος· κενό όταν το θέμα δεν έχει διαφάνεια. */
export function slideRange(topicId) {
  const week = Object.values(WEEKS).find((w) => Object.hasOwn(w.topics, topicId))
  if (!week) return ''
  const numbers = week.topics[topicId]
  const range = numbers.length > 1 ? `${numbers[0]}–${numbers.at(-1)}` : `${numbers[0]}`
  return `${week.page ?? 'διαφ.'} ${range}`
}
