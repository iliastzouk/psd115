/**
 * Ακαδημαϊκή πλοήγηση (Phase 1C-C): course → units → topics, pure (χωρίς React/browser APIs).
 *
 * Πηγές αλήθειας (καμία αντιγραφή εδώ):
 *  - ταυτότητα μαθήματος (κωδικός, τίτλος): academic registry
 *  - units: content course.js · topics (topicId → unit + legacySlug): content topics.js
 *  - canonical URLs: paths.js
 * Τα legacy κλειδιά (/week/...) εκτίθενται ΜΟΝΟ ως `legacyKey`, για να βρει το υπάρχον περιεχόμενο
 * τα δεδομένα του (π.χ. τίτλους του lessonNav)· ποτέ ως ταυτότητα ή link.
 */
import { registry } from '../academic/data/index.js'
import { getCurrentTerm, getEnrollments, getFinalExam } from '../academic/selectors.js'
import { DEFAULT_TERMS, unitWords } from '../content/terms.js'
import { addDays, localDate } from '../study/studyPlan.js'
import { getContentCourse, getCourseExam, getUnit } from './catalog.js'
import { courseHub } from './courseHub.js'
import { LEGACY_TOOLS, legacyKeyForTopic } from './legacy.js'
import { coursePath, studyPath, topicPath, unitPath } from './paths.js'
import { unitScope } from './scope.js'

/** Ταυτότητα μαθήματος από το registry (ή null αν δεν υπάρχει). */
export function courseIdentity(courseId) {
  const course = registry.courses.find((c) => c.id === courseId)
  if (!course) return null
  return { courseId: course.id, code: course.code, title: course.title, hasContent: Boolean(getContentCourse(courseId)) }
}

/** Ημερομηνία και ώρα της τελικής εξέτασης από το registry· null αν δεν είναι καταχωρισμένη. */
export const courseFinalExam = (courseId) => getFinalExam(registry, courseId)

/**
 * Η μέρα ως την οποία μετρά το πρόγραμμα: η ημερομηνία της εξέτασης ή, όσο δεν είναι γνωστή, η πρώτη πιθανή
 * (manifest `exam.earliestDate`)· null αν δεν ξέρουμε τίποτα από τα δύο.
 */
export const coursePlanDate = (courseId) => courseFinalExam(courseId)?.date ?? getCourseExam(courseId)?.earliestDate ?? null

/** Παραμονή και ημέρα κάθε τελικής εξέτασης που προηγείται του μαθήματος: τότε προτεραιότητα έχει το άλλο μάθημα. */
export function reservedExamDays(courseId) {
  const own = coursePlanDate(courseId)
  if (!own) return []
  const earlier = registry.courses
    .map((course) => ({ courseId: course.id, date: courseFinalExam(course.id)?.date }))
    .filter((exam) => exam.date && exam.date < own)
    .sort((a, b) => a.date.localeCompare(b.date))
  const days = new Map(earlier.map((exam) => [addDays(exam.date, -1), exam.courseId]))
  for (const exam of earlier) days.set(exam.date, exam.courseId)
  return [...days].map(([date, other]) => ({ date, courseId: other })).sort((a, b) => a.date.localeCompare(b.date))
}

/** Id του τρέχοντος εξαμήνου· null αν δεν έχει δηλωθεί. */
export const currentTermId = () => getCurrentTerm(registry)?.id ?? null

/** Μαθήματα ενός εξαμήνου που δηλώνουν την εξέτασή τους (manifest `exam`), με τη σειρά που εξετάζονται· τελευταία όσα δεν έχουν ακόμα ημερομηνία. */
export const termExamCourses = (termId) => getEnrollments(registry, { termId })
  .map(({ courseId }) => ({ courseId, date: coursePlanDate(courseId), known: Boolean(courseFinalExam(courseId)) }))
  .filter(({ courseId, date }) => date && getCourseExam(courseId))
  .sort((a, b) => b.known - a.known || a.date.localeCompare(b.date))

/**
 * Το ενεργό μάθημα μιας επιλυμένης διαδρομής (resolveLocation)· `null` όταν η διαδρομή δεν έχει μάθημα (αρχική
 * μαθημάτων, εξάμηνα, Not Found εκτός μαθήματος, παλιά διαδρομή που δεν υπάρχει). Καμία σιωπηλή προεπιλογή (Φάση 6c).
 */
export function activeCourseId(identity) {
  const id = identity?.courseId
  return id && courseIdentity(id) ? id : null
}

/** Αρχική σελίδα ενός μαθήματος: το canonical `/:courseId` (η `/` είναι η αρχική μαθημάτων). */
export const courseHomePath = (courseId) => coursePath(courseId)

/** Αρχική μαθημάτων της εφαρμογής (Φάση 6c): courseHub πάνω στο registry και στον κατάλογο περιεχομένου. */
export const appCourseHub = (today = localDate(new Date())) => courseHub(registry, (courseId) => Boolean(getContentCourse(courseId)), { today })

/** Πώς λέγονται οι units του μαθήματος μέσα σε πρόταση (terms.js). */
export const courseUnitWords = (courseId) => unitWords(getContentCourse(courseId)?.course.terms ?? DEFAULT_TERMS)

/** Units ενός μαθήματος, ταξινομημένες κατά `order`. Κενό για μάθημα χωρίς περιεχόμενο. */
export function courseUnits(courseId) {
  const content = getContentCourse(courseId)
  if (!content) return []
  return [...content.course.units]
    .sort((a, b) => a.order - b.order)
    .map((u) => ({ courseId, unitId: u.id, order: u.order, label: u.label, title: u.title, path: unitPath(courseId, u.id) }))
}

/** Topics μιας unit, με τη σειρά του topics.js. */
export function unitTopics(courseId, unitId) {
  const content = getContentCourse(courseId)
  if (!content || !getUnit(courseId, unitId)) return []
  return content.topics
    .filter((t) => t.unit === unitId)
    .map((t) => ({
      courseId,
      unitId,
      topicId: t.id,
      title: t.title,
      legacySlug: t.legacySlug,
      legacyKey: legacyKeyForTopic(courseId, t),
      path: topicPath(courseId, t.id),
    }))
}

/**
 * Συνδέει εγγραφές παρουσίασης του περιεχομένου (π.χ. κάρτες θεμάτων) με τα canonical topics.
 * Η σειρά και η ταυτότητα έρχονται από τα topics· οι εγγραφές δίνουν μόνο κείμενο/εμφάνιση.
 * @template T
 * @param {string} courseId
 * @param {string} unitId
 * @param {T[]} items
 * @param {(item: T) => string} getSlug  legacy slug της εγγραφής
 * @returns {(T & { topicId: string, path: string })[]}
 */
export function withTopics(courseId, unitId, items, getSlug) {
  const bySlug = new Map(items.map((item) => [getSlug(item), item]))
  return unitTopics(courseId, unitId)
    .filter((t) => bySlug.has(t.legacySlug))
    .map((t) => ({ ...bySlug.get(t.legacySlug), topicId: t.topicId, path: t.path }))
}

/** Προηγούμενο/επόμενο topic μέσα στην ίδια unit. */
export function topicNeighbors(courseId, topicId) {
  const topic = getContentCourse(courseId)?.topics.find((t) => t.id === topicId)
  if (!topic) return { prev: null, next: null }
  const list = unitTopics(courseId, topic.unit)
  const i = list.findIndex((t) => t.topicId === topicId)
  return { prev: list[i - 1] ?? null, next: list[i + 1] ?? null }
}

/** Προηγούμενη/επόμενη unit του μαθήματος. */
export function unitNeighbors(courseId, unitId) {
  const list = courseUnits(courseId)
  const i = list.findIndex((u) => u.unitId === unitId)
  if (i < 0) return { prev: null, next: null }
  return { prev: list[i - 1] ?? null, next: list[i + 1] ?? null }
}

/** Εργαλεία μελέτης μιας unit (canonical /study URLs). */
export function unitTools(courseId, unitId) {
  if (!getUnit(courseId, unitId)) return []
  return LEGACY_TOOLS.map((tool) => ({ tool, path: studyPath(tool, unitScope(courseId, unitId)) }))
}
