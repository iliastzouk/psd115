/**
 * PSD200 — canonical topic identities, ένα topic ανά εβδομαδιαία ενότητα.
 *
 * Δεν υπάρχουν legacy slugs ή παλιές /week/N διαδρομές για το PSD200.
 * Τα ids είναι σταθερά και ανεξάρτητα από το pathname.
 */
export const topics = Object.freeze([
  { id: 'developmental-psychology-intro', unit: 'w01' },
  { id: 'development-theories', unit: 'w02' },
  { id: 'prenatal-development-birth', unit: 'w03' },
  { id: 'infant-physical-development', unit: 'w04' },
  { id: 'infant-cognitive-development', unit: 'w05' },
  { id: 'infant-social-personality-development', unit: 'w06' },
  { id: 'preschool-physical-cognitive-development', unit: 'w07' },
  { id: 'preschool-social-personality-development', unit: 'w08' },
  { id: 'middle-childhood-physical-cognitive-development', unit: 'w09' },
  { id: 'middle-childhood-social-personality-development', unit: 'w10' },
  { id: 'adolescent-physical-cognitive-development', unit: 'w11' },
  { id: 'adolescent-social-personality-development', unit: 'w12' },
  { id: 'special-topics', unit: 'w13' },
].map(Object.freeze))
