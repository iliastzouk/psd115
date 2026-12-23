/**
 * Βοηθοί για εβδομάδες του PSD200 που στηρίζονται ΜΟΝΟ στον Οδηγό Μελέτης (δεν υπάρχουν ακόμα οι παρουσιάσεις τους).
 * Κάθε κάρτα, ερώτηση και απάντηση δηλώνει την τυπωμένη σελίδα του Οδηγού που τη στηρίζει. Τα ids γράφονται ρητά:
 * δεν αλλάζουν και δεν ξαναχρησιμοποιούνται (ids.ledger.json).
 */
const ref = (pages) => `(Οδηγός Μελέτης, σελ. ${pages})`

export function guideMaterial(category) {
  const categoryId = category.id
  return {
    card: (id, front, back, pages) => ({ id, categoryId, front, back: `${back} ${ref(pages)}` }),
    /** Πολλαπλής επιλογής: πρώτα η σωστή· η εφαρμογή ανακατεύει τις επιλογές σε κάθε εμφάνιση. */
    mcq: (id, question, correct, wrong, explanation, pages) => ({
      id, categoryId, type: 'mcq', question, options: [correct, ...wrong], correctIndex: 0, explanation: `${explanation} ${ref(pages)}`,
    }),
    tf: (id, question, isTrue, explanation, pages) => ({
      id, categoryId, type: 'tf', question, options: ['Σωστό', 'Λάθος'], correctIndex: isTrue ? 0 : 1, explanation: `${explanation} ${ref(pages)}`,
    }),
    /** Ανάπτυξης: `missing` = τι πρέπει να προστεθεί από την παρουσίαση ή το βιβλίο για πλήρη απάντηση. */
    open: (id, question, answer, pages, missing) => ({
      id, question, idealAnswer: `${answer} ${ref(pages)}\n\nΣυμπλήρωσε από την παρουσίαση ή το βιβλίο: ${missing}`,
    }),
  }
}
