/**
 * PSD200 manifest — 13 εβδομάδες.
 * Η 1η εβδομάδα έχει πλέον επιμελημένο περιεχόμενο από τις διαθέσιμες διαφάνειες·
 * οι υπόλοιπες εβδομάδες παραμένουν ως outline μέχρι να δοθεί και να ελεγχθεί το υλικό τους.
 */
import { course } from './course.js'
import { topics as topicIdentities } from './topics.js'
import { study } from './study.js'
import { studyGuideOutline } from './studyGuideOutline.js'
import { week1Lesson } from './units/w01.js'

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
    ...(topic.unit === 'w01' ? week1Lesson : {}),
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
  slides: {
    decks: { w01: 'psd200Week1' },
    // Η 1η εβδομάδα αποτελεί ενιαία θεματική ενότητα· οι αριθμοί αντιστοιχούν στις 41 σελίδες του tagged PDF.
    byTopic: {
      'developmental-psychology-intro': Array.from({ length: 41 }, (_, index) => index + 1),
    },
  },
  provenance: course.provenance,
}
