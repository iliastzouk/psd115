/** PSD215 manifest — 13 εβδομάδες: οι 9 της εξεταστέας ύλης με θεματικές σελίδες, οι άλλες 4 με σύνοψη (docs/psd215-sources.md). */
import { outlineLesson, topicLesson } from '../studyMaterial.js'
import { course } from './course.js'
import { exam } from './exam.js'
import { outline } from './outline.js'
import { slides } from './slides.js'
import { study } from './study.js'
import { topics as topicIdentities } from './topics.js'
import { weeks } from './units/index.js'

const OUT_NOTE = 'Εκτός ύλης της τελικής εξέτασης, σύμφωνα με την ανακοίνωση «Ύλη Τελικής Εξέτασης».'

function lessonOf({ id, unit }) {
  if (outline[unit]) return outlineLesson(outline[unit], course.units.findIndex((entry) => entry.id === unit), OUT_NOTE)
  const { topics: week } = weeks[unit]
  const content = week[id]
  if (!content) throw new Error(`PSD215: λείπει το υλικό για «${id}»`)
  return topicLesson(content, Object.keys(week).indexOf(id), content.source)
}

export const topics = Object.freeze(topicIdentities.map((topic) => Object.freeze({ ...topic, lesson: Object.freeze(lessonOf(topic)) })))

export const psd215 = {
  id: course.id,
  terms: course.terms,
  units: course.units,
  topics,
  study,
  exam,
  docs: [],
  slides,
  provenance: course.provenance,
}
