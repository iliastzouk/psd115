/** PSD110 manifest — 13 εβδομάδες, με θεματικές σελίδες από τις πηγές του μαθήματος (docs/psd110-sources.md). */
import { topicLesson } from '../studyMaterial.js'
import { course } from './course.js'
import { exam } from './exam.js'
import { study } from './study.js'
import { topics as topicIdentities } from './topics.js'
import { weeks } from './units/index.js'

export const topics = Object.freeze(topicIdentities.map((topic) => {
  const { topics: week } = weeks[topic.unit]
  const content = week[topic.id]
  if (!content) throw new Error(`PSD110: λείπει το υλικό για «${topic.id}»`)
  return Object.freeze({ ...topic, lesson: Object.freeze(topicLesson(content, Object.keys(week).indexOf(topic.id), content.source)) })
}))

export const psd110 = {
  id: course.id,
  terms: course.terms,
  units: course.units,
  topics,
  study,
  exam,
  docs: [],
  provenance: course.provenance,
}
