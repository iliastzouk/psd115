/**
 * Διαφάνειες του PSD110: ένα ιδιωτικό PDF 36 σελίδων με τις σημειώσεις του κεφ. 1 και τις παρουσιάσεις
 * των κεφ. 2, 4–10 και 12, με τη σειρά των εβδομάδων. Εδώ υπάρχει μόνο η αντιστοίχιση αριθμών· τα αρχεία
 * δεν μπαίνουν στο repo (docs/PSD200_PRIVATE_ACCESS_SETUP.md). Οι αριθμοί μετρούν μέσα στην κάθε παρουσίαση.
 */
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

const entries = Object.entries(WEEKS)
const deckId = (week) => `psd110-${week}`

export const TOTAL_PAGES = entries.reduce((sum, [, week]) => sum + week.count, 0)

export const slides = {
  decks: Object.fromEntries(entries.map(([week]) => [week, deckId(week)])),
  byTopic: Object.assign({}, ...entries.map(([, week]) => week.topics)),
}

/** «διαφ. 2–4» για τη γραμμή πηγής ενός θέματος· κενό όταν το θέμα δεν έχει διαφάνεια. */
export function slideRange(topicId) {
  const week = entries.map(([, w]) => w).find((w) => Object.hasOwn(w.topics, topicId))
  if (!week) return ''
  const numbers = week.topics[topicId]
  const range = numbers.length > 1 ? `${numbers[0]}–${numbers.at(-1)}` : `${numbers[0]}`
  return `${week.page ?? 'διαφ.'} ${range}`
}

/** Οι εγγραφές για το κοινό slideDeckRegistry. */
export const PSD110_DECKS = Object.fromEntries(entries.map(([week, { count, label }], index) => {
  const offset = entries.slice(0, index).reduce((sum, [, previous]) => sum + previous.count, 0)
  const headerTitle = `${label} · ${Number(week.slice(1))}η εβδομάδα`
  return [deckId(week), {
    bodies: {},
    totalSlides: count,
    deckToPdfPage: (n) => n + offset,
    headerTitle,
    ariaLabel: `Ιδιωτικές διαφάνειες PSD110: ${headerTitle}`,
    privateDeck: { key: 'psd110', totalPages: TOTAL_PAGES, courseLabel: 'PSD110', fileHint: 'PSD110 - όλες οι διαφάνειες.pdf' },
  }]
}))
