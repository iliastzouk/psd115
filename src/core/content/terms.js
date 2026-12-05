/** Default course terminology and pure normalization of optional manifest terms. */
export const DEFAULT_TERMS = Object.freeze({ unit: 'Ενότητα', units: 'Ενότητες', unitShort: 'Ενότ.' })

/** Ορολογία του μαθήματος, με τα κενά από την προεπιλογή. */
export const courseTerms = (manifest) => Object.freeze({ ...DEFAULT_TERMS, ...(manifest?.terms ?? {}) })
