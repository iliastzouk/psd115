/**
 * PSD200 manifest — δομή εβδομάδων / topics από τα επίσημα έγγραφα F2026.
 *
 * Αυτό το manifest δεν εισάγεται ακόμη στο content/courses/index.js:
 * η ύλη, οι κάρτες, οι ερωτήσεις και οι πηγές των lesson pages δεν έχουν ολοκληρωθεί.
 */
import { course } from './course.js'
import { topics } from './topics.js'
import { study } from './study.js'

export const psd200 = {
  id: course.id,
  terms: course.terms,
  units: course.units,
  topics,
  study,
  docs: [],
  provenance: course.provenance,
}
