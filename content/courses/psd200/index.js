/**
 * PSD200 manifest — 13 εβδομάδες, με study-guide outline από την επίσημη πηγή.
 *
 * Δεν εισάγεται ακόμη στο content/courses/index.js: ο outline δεν ισοδυναμεί με ολοκληρωμένο
 * lesson content και οι κάρτες/κουίζ/απαντήσεις δεν έχουν ακόμη επιμεληθεί.
 */
import { course } from './course.js'
import { topics as topicIdentities } from './topics.js'
import { study } from './study.js'
import { studyGuideOutline } from './studyGuideOutline.js'

const outlineByUnit = new Map(studyGuideOutline.map((entry) => [entry.unit, entry]))
const unitById = new Map(course.units.map((unit) => [unit.id, unit]))

export const topics = Object.freeze(topicIdentities.map((topic) => {
  const outline = outlineByUnit.get(topic.unit)
  const unit = unitById.get(topic.unit)
  if (!outline || !unit) throw new Error(`PSD200: λείπει outline ή unit για «${topic.unit}»`)

  const lesson = {
    intro: outline.summary,
    focusAreas: outline.focus,
    keywords: outline.keywords,
    sourcePage: outline.sourcePage,
    accent: ['sky', 'emerald', 'violet'][(unit.order - 1) % 3],
  }
  if (outline.sourceNote) lesson.sourceNote = outline.sourceNote

  return Object.freeze({ ...topic, title: unit.title, lesson: Object.freeze(lesson) })
}))

export const psd200 = {
  id: course.id,
  terms: course.terms,
  units: course.units,
  topics,
  study,
  docs: [],
  provenance: course.provenance,
}
