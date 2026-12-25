/** PSD210 manifest — 13 εβδομάδες με θεματικές σελίδες, όλες μέσα στην ύλη (docs/psd210-sources.md). */
import { topicLesson } from '../studyMaterial.js'
import { course } from './course.js'
import { exam } from './exam.js'
import { slides } from './slides.js'
import { study } from './study.js'
import { topics as topicIdentities } from './topics.js'
import { weeks } from './units/index.js'

function lessonOf({ id, unit }) {
  const { topics: week } = weeks[unit]
  const content = week[id]
  if (!content) throw new Error(`PSD210: λείπει το υλικό για «${id}»`)
  return topicLesson(content, Object.keys(week).indexOf(id), content.source)
}

export const topics = Object.freeze(topicIdentities.map((topic) => Object.freeze({ ...topic, lesson: Object.freeze(lessonOf(topic)) })))

export const psd210 = {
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
