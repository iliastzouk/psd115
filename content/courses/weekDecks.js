/**
 * Διαφάνειες ενός μαθήματος σε ένα ιδιωτικό PDF: οι παρουσιάσεις των εβδομάδων η μία μετά την άλλη.
 * Εδώ υπολογίζεται μόνο ποια σελίδα του PDF είναι κάθε διαφάνεια· τα αρχεία δεν μπαίνουν στο repo (docs/PSD200_PRIVATE_ACCESS_SETUP.md).
 *
 * @param {{ key: string, courseLabel: string, fileHint: string, idPrefix?: string, weeks: { week: string, count: number, title: string }[] }} config
 *  key = κλειδί στο src/server/privateDecks.js· weeks με τη σειρά που έχουν μέσα στο PDF
 *  idPrefix = αρχή των deck ids, όταν ένα μάθημα έχει και δεύτερο PDF (προεπιλογή: το key)
 */
export function weekDecks({ key, courseLabel, fileHint, idPrefix = key, weeks }) {
  const totalPages = weeks.reduce((sum, { count }) => sum + count, 0)
  const deckId = (week) => `${idPrefix}-${week}`
  let offset = 0
  const registry = Object.fromEntries(weeks.map(({ week, count, title }) => {
    const before = offset
    offset += count
    return [deckId(week), {
      bodies: {},
      totalSlides: count,
      deckToPdfPage: (n) => n + before,
      headerTitle: title,
      ariaLabel: `Ιδιωτικές διαφάνειες ${courseLabel}: ${title}`,
      privateDeck: { key, totalPages, courseLabel, fileHint },
    }]
  }))
  return { decks: Object.fromEntries(weeks.map(({ week }) => [week, deckId(week)])), registry, totalPages }
}
