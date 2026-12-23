export function shuffle(array, random = Math.random) {
  const copy = [...array]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/**
 * Αντίγραφο ερώτησης πολλαπλής επιλογής με ανακατεμένες επιλογές και αντίστοιχο correctIndex.
 * Οι ερωτήσεις Σ/Λ μένουν ως έχουν (σταθερή σειρά «Σωστό / Λάθος»). Το id δεν αλλάζει,
 * οπότε η πρόοδος δεν επηρεάζεται.
 *
 * Η γεννήτρια δίνεται χωριστά: η συνάρτηση που επιστρέφεται δέχεται μόνο την ερώτηση, άρα μπαίνει με ασφάλεια σε `map`.
 */
export const optionShuffler = (random) => (q) => {
  if (!q || q.type !== 'mcq' || !Array.isArray(q.options)) return q
  const order = shuffle(q.options.map((_, i) => i), random)
  return {
    ...q,
    options: order.map((i) => q.options[i]),
    correctIndex: order.indexOf(q.correctIndex),
  }
}

export const shuffleQuestionOptions = optionShuffler(() => Math.random())
