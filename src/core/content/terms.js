/** Default course terminology and pure normalization of optional manifest terms. */
export const DEFAULT_TERMS = Object.freeze({ unit: 'Ενότητα', units: 'Ενότητες', unitShort: 'Ενότ.' })

/** Ορολογία του μαθήματος, με τα κενά από την προεπιλογή. */
export const courseTerms = (manifest) => Object.freeze({ ...DEFAULT_TERMS, ...(manifest?.terms ?? {}) })

/** Οι όροι μέσα σε πρόταση: «εβδομάδα», «εβδομάδες», «εβδομάδας». Οι όροι των μαθημάτων είναι θηλυκά σε -α. */
export const unitWords = (terms = DEFAULT_TERMS) => {
  const one = terms.unit.toLowerCase()
  return Object.freeze({ one, many: terms.units.toLowerCase(), of: `${one}ς` })
}
