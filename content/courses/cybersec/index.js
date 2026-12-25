/** Ψηφιακή Ασφάλεια manifest — 11 ενότητες από δημόσιες πηγές (docs/cybersec-sources.md). Προσωρινό: αφαιρείται μετά την εξέταση. */
import { topicLesson } from '../studyMaterial.js'
import { course } from './course.js'
import { exam } from './exam.js'
import { study } from './study.js'
import { topics as topicIdentities } from './topics.js'
import { units } from './units/index.js'

export const topics = Object.freeze(topicIdentities.map((topic) => {
  const { topics: unit } = units[topic.unit]
  const content = unit[topic.id]
  if (!content) throw new Error(`Ψηφιακή Ασφάλεια: λείπει το υλικό για «${topic.id}»`)
  return Object.freeze({ ...topic, lesson: Object.freeze(topicLesson(content, Object.keys(unit).indexOf(topic.id), content.source)) })
}))

export const cybersec = {
  id: course.id,
  terms: course.terms,
  units: course.units,
  topics,
  study,
  exam,
  docs: [],
  provenance: course.provenance,
}
