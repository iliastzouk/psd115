/** Ψηφιακή Ασφάλεια manifest — 11 ενότητες από δημόσιες πηγές (docs/cybersec-sources.md). Προσωρινό: αφαιρείται μετά την εξέταση. */
import { topicLesson } from '../studyMaterial.js'
import { course } from './course.js'
import { exam } from './exam.js'
import { officialLinks } from './links.js'
import { study } from './study.js'
import { topics as topicIdentities } from './topics.js'
import { units } from './units/index.js'

/** Η πηγή κάθε στοιχείου είναι η τελευταία του γραμμή ή παρένθεση. */
const citations = ({ source, sections, flashcards, quizQuestions, examQuestions }) => [
  source,
  ...sections.map(({ body }) => body),
  ...flashcards.map(({ back }) => back),
  ...quizQuestions.map(({ explanation }) => explanation),
  ...examQuestions.map(({ idealAnswer }) => idealAnswer),
].map((text) => text.slice(Math.max(0, text.lastIndexOf('\n'))).match(/\([^()]*(?:\([^()]*\)[^()]*)*\)$|^Πηγές: .*/)?.[0] ?? '')

export const topics = Object.freeze(topicIdentities.map((topic) => {
  const { topics: unit } = units[topic.unit]
  const content = unit[topic.id]
  if (!content) throw new Error(`Ψηφιακή Ασφάλεια: λείπει το υλικό για «${topic.id}»`)
  const sourceLinks = officialLinks(citations(content))
  const lesson = { ...topicLesson(content, Object.keys(unit).indexOf(topic.id), content.source), ...(sourceLinks.length ? { sourceLinks } : {}) }
  return Object.freeze({ ...topic, lesson: Object.freeze(lesson) })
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
