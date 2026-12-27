/**
 * Κατάλογος περιεχομένου για το routing: ποια μαθήματα έχουν περιεχόμενο και ποιες units / topics /
 * έγγραφα υπάρχουν. Όλα προκύπτουν από ρητά δεδομένα του content/ — ποτέ από pathname.
 * Φάση 6d-α: από τα manifests των μαθημάτων (src/core/content/index.js), όχι από ρητή λίστα εδώ.
 */
import { CONTENT_CATALOG as CONTENT_COURSES, COURSE_EXAMS, TOPIC_DECKS, TOPIC_SLIDES } from '../content/index.js'

export const contentCourseIds = () => Object.keys(CONTENT_COURSES)
export const getContentCourse = (courseId) => (Object.hasOwn(CONTENT_COURSES, courseId) ? CONTENT_COURSES[courseId] : null)
export const getUnit = (courseId, unitId) => getContentCourse(courseId)?.course.units.find((u) => u.id === unitId) ?? null
export const getTopic = (courseId, topicId) => getContentCourse(courseId)?.topics.find((t) => t.id === topicId) ?? null
export const getDoc = (courseId, docId) => getContentCourse(courseId)?.docs.find((d) => d.id === docId) ?? null
export const getUnitTopics = (courseId, unitId) => getContentCourse(courseId)?.topics.filter((t) => t.unit === unitId) ?? []
/** Διαφάνειες ενός θέματος (αριθμοί του deck του, getTopicDeck)· null όταν δεν υπάρχουν (Φάση 6d-α: ανά topicId). */
export const getTopicSlides = (courseId, topicId) => (Object.hasOwn(TOPIC_SLIDES, courseId) && Object.hasOwn(TOPIC_SLIDES[courseId], topicId) ? TOPIC_SLIDES[courseId][topicId] : null)
/** Το deck ενός θέματος: το δικό του όπου δηλώνεται, αλλιώς της unit του· null όταν δεν υπάρχει. */
export const getTopicDeck = (courseId, topicId) => (Object.hasOwn(TOPIC_DECKS, courseId) && Object.hasOwn(TOPIC_DECKS[courseId], topicId)
  ? TOPIC_DECKS[courseId][topicId]
  : getUnit(courseId, getTopic(courseId, topicId)?.unit)?.deck ?? null)
/** Εξεταστέα ύλη και μορφή της τελικής εξέτασης· null όταν το μάθημα δεν τη δηλώνει. */
export const getCourseExam = (courseId) => (Object.hasOwn(COURSE_EXAMS, courseId) ? COURSE_EXAMS[courseId] : null)

const TOPIC_ID_RE = /^[a-z0-9][a-z0-9-]*$/

/**
 * Έλεγχος του ρητού πίνακα θεμάτων ενός μαθήματος. Η legacy αντιστοίχιση (`legacySlug` ↔ slugs του περιεχομένου της
 * unit) ελέγχεται ΜΟΝΟ για θέματα που δηλώνουν `legacySlug` (Φάση 6d-α).
 * @param {{ course: { id: string, units: { id: string }[] }, topics: { id: string, unit: string, legacySlug?: string }[],
 *           unitSlugs: Record<string, string[]> }} input  unitSlugs = τα legacy slugs του περιεχομένου κάθε unit που τα έχει
 * @returns {string[]} σφάλματα (κενό = έγκυρο)
 */
export function checkTopicMap({ course, topics, unitSlugs }) {
  const errors = []
  const unitIds = new Set(course.units.map((u) => u.id))
  const ids = new Set()
  const paths = new Set()
  const covered = new Set()
  for (const t of topics) {
    const w = `topic «${t?.id}»`
    if (typeof t?.id !== 'string' || !TOPIC_ID_RE.test(t.id)) errors.push(`${w}: άκυρο id`)
    if (ids.has(t.id)) errors.push(`${w}: διπλό topicId`)
    ids.add(t.id)
    const canonical = `/${course.id}/topics/${t.id}`
    if (paths.has(canonical)) errors.push(`${w}: διπλό canonical path ${canonical}`)
    paths.add(canonical)
    if (!unitIds.has(t.unit)) errors.push(`${w}: χωρίς έγκυρη unit («${t.unit}»)`)
    if (t.legacySlug === undefined) continue
    if (unitIds.has(t.unit) && !(unitSlugs[t.unit] ?? []).includes(t.legacySlug)) errors.push(`${w}: χωρίς legacy αντιστοίχιση («${t.unit}/${t.legacySlug}»)`)
    const key = `${t.unit}/${t.legacySlug}`
    if (covered.has(key)) errors.push(`${w}: το ${key} αντιστοιχεί σε δύο topics`)
    covered.add(key)
  }
  for (const [unit, slugs] of Object.entries(unitSlugs)) {
    for (const slug of slugs) if (!covered.has(`${unit}/${slug}`)) errors.push(`θέμα ${unit}/${slug}: λείπει από τον πίνακα θεμάτων`)
  }
  return errors
}
