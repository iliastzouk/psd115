/**
 * PSD200 manifest — 13 εβδομάδες.
 * Η 1η εβδομάδα διαθέτει εννέα αυτοτελείς θεματικές σελίδες με αντίστοιχες διαφάνειες.
 * Οι w02 και w05–w12 έχουν θεματικές σελίδες από τις παρουσιάσεις τους (units/slideWeeks.js).
 * Η w04 έχει υλικό μόνο από τον Οδηγό Μελέτης, γιατί η παρουσίασή της δεν διαβάστηκε ακόμη (units/guideWeeks.js).
 * Οι w03 και w13 μένουν ως outline: είναι εκτός εξεταστέας ύλης.
 */
import { course } from './course.js'
import { topics as topicIdentities } from './topics.js'
import { study } from './study.js'
import { studyGuideOutline } from './studyGuideOutline.js'
import { week1Lesson } from './units/w01.js'
import { guideWeeks } from './units/guideWeeks.js'
import { slideWeeks } from './units/slideWeeks.js'
import { bookChapter, exam } from './exam.js'

const outlineByUnit = new Map(studyGuideOutline.map((entry) => [entry.unit, entry]))
const unitById = new Map(course.units.map((unit) => [unit.id, unit]))

const ids = (prefix, from, to) => Array.from(
  { length: to - from + 1 },
  (_, index) => `${prefix}${String(from + index).padStart(2, '0')}`,
)

const week1TopicConfig = {
  'developmental-psychology-intro': {
    section: 0, slides: [1, 2, 3, 4, 8, 9, 10, 11], flashcards: ids('w01-fc-', 1, 4), quiz: ['w01-q-01'],
    exam: ['w01-exam-01'], checklist: [0],
  },
  'development-periods-domains': {
    section: 1, slides: [12, 13, 14, 15], flashcards: ids('w01-fc-', 5, 8), quiz: ids('w01-q-', 2, 4),
    exam: ['w01-exam-02'], checklist: [1, 2],
  },
  'victor-aveyron': {
    section: 2, slides: [5, 6, 7, 40], flashcards: ids('w01-fc-', 16, 17), quiz: ['w01-q-08'],
    exam: ['w01-exam-03', 'w01-exam-09'], checklist: [3],
  },
  'history-childhood-study': {
    section: 3, slides: [16, 17, 18, 19, 20, 21, 22, 23, 24], flashcards: ids('w01-fc-', 9, 15), quiz: ids('w01-q-', 5, 7),
  },
  'four-developmental-issues': {
    section: 4, slides: [25, 26, 27, 28, 29, 30], flashcards: ids('w01-fc-', 18, 25), quiz: ids('w01-q-', 9, 12),
    exam: ['w01-exam-04'], checklist: [4], memoryHackLines: week1Lesson.memoryHackLines,
    traps: ['w01-trap-development', 'w01-trap-domains', 'w01-trap-periods'],
  },
  'research-aims-quality': {
    section: 5, slides: [31, 32, 33], flashcards: ids('w01-fc-', 30, 34), quiz: ['w01-q-14', 'w01-q-15'],
    traps: ['w01-trap-criteria'],
  },
  'research-methods-experiment': {
    section: 6, slides: [34, 35], flashcards: [...ids('w01-fc-', 26, 29), ...ids('w01-fc-', 35, 37)],
    quiz: ['w01-q-13', 'w01-q-16', 'w01-q-17', 'w01-q-18'], exam: ['w01-exam-05'],
    checklist: [5],
  },
  'correlation-research-designs': {
    section: 7, slides: [36, 37], flashcards: ids('w01-fc-', 38, 41),
    quiz: ids('w01-q-', 19, 23), exam: ['w01-exam-06', 'w01-exam-07'],
    checklist: [6], traps: ['w01-trap-correlation', 'w01-trap-designs'],
  },
  'developmental-research-ethics': {
    section: 8, slides: [38, 39, 41], flashcards: ['w01-fc-42'], quiz: ['w01-q-24'],
    exam: ['w01-exam-08'],
  },
}

function formatSlideRange(slides) {
  const ranges = []
  for (const slide of slides) {
    const previous = ranges[ranges.length - 1]
    if (previous && slide === previous[1] + 1) previous[1] = slide
    else ranges.push([slide, slide])
  }
  return ranges
    .map(([start, end]) => start === end ? String(start) : `${start}–${end}`)
    .join(', ')
}

const byId = (items) => new Map(items.map((item) => [item.id, item]))
const cardsById = byId(study.flashcards)
const questionsById = byId(study.quizQuestions)
const examById = byId(week1Lesson.examQuestions)
const trapsById = byId(week1Lesson.traps)

const PARTIAL_NOTE = 'Υπάρχουν μόνο όσα τεκμηριώνει ο Οδηγός Μελέτης. Η εξέταση βασίζεται στην παρουσίαση της εβδομάδας, που δεν έχει προστεθεί ακόμα: διάβασέ την πρώτα από την πλατφόρμα.'
const OUT_NOTE = 'Εκτός ύλης της τελικής εξέτασης, σύμφωνα με την ανακοίνωση της διδάσκουσας.'

const accentAt = (index) => ['sky', 'emerald', 'violet'][index % 3]
const pick = (source, keys) => Object.fromEntries(keys.filter((key) => key in source).map((key) => [key, source[key]]))

/** Μάθημα ενός topic από εβδομάδα με παρουσίαση (slideWeek). */
function slideLesson(week, topicId) {
  const content = week.topics[topicId]
  if (!content) throw new Error(`PSD200: λείπει το υλικό για «${topicId}»`)
  return {
    pptRange: `Διαφάνειες ${formatSlideRange(content.slides)}`,
    accent: accentAt(Object.keys(week.topics).indexOf(topicId)),
    categoryId: content.category.id,
    flashcards: content.flashcards.map((card) => card.id),
    lessonQuizIds: content.quizQuestions.map((question) => question.id),
    ...pick(content, ['sections', 'examQuestions', 'progressChecklist', 'traps', 'memoryHackLines', 'sourceNote']),
  }
}

/** Θεωρία, κάρτες, κουίζ και λίστα ελέγχου μιας εβδομάδας που στηρίζεται στον Οδηγό. */
function guideLesson(unitId) {
  const week = guideWeeks[unitId]
  if (!week) return {}
  return {
    sections: week.sections,
    categoryId: week.category.id,
    flashcards: week.flashcards.map((card) => card.id),
    lessonQuizIds: week.quizQuestions.map((question) => question.id),
    examQuestions: week.examQuestions,
    progressChecklist: [
      'Διάβασα ολόκληρη την παρουσίαση της εβδομάδας από την πλατφόρμα',
      `Διάβασα τη σύνοψη του κεφαλαίου: ${bookChapter(unitId)}`,
      week.exercise,
      'Απάντησα από μνήμης, γραπτά, στις ερωτήσεις ανάπτυξης της εβδομάδας',
    ],
  }
}

export const topics = Object.freeze(topicIdentities.map((topic) => {
  const outline = outlineByUnit.get(topic.unit)
  const unit = unitById.get(topic.unit)
  if (!outline || !unit) throw new Error(`PSD200: λείπει outline ή unit για «${topic.unit}»`)

  if (topic.unit === 'w01') {
    const config = week1TopicConfig[topic.id]
    if (!config) throw new Error(`PSD200: λείπει η θεματική διαμόρφωση για «${topic.id}»`)
    const section = week1Lesson.sections[config.section]
    const lesson = {
      sections: [section],
      pptRange: `Διαφάνειες ${formatSlideRange(config.slides)}`,
      accent: accentAt(config.section),
      flashcards: config.flashcards.filter((id) => cardsById.has(id)),
      lessonQuizIds: config.quiz.filter((id) => questionsById.has(id)),
      ...(config.exam ? { examQuestions: config.exam.map((id) => examById.get(id)).filter(Boolean) } : {}),
      ...(config.checklist ? { progressChecklist: config.checklist.map((index) => week1Lesson.progressChecklist[index]) } : {}),
      ...(config.memoryHackLines ? { memoryHackLines: config.memoryHackLines } : {}),
      ...(config.traps ? { traps: config.traps.map((id) => trapsById.get(id)).filter(Boolean) } : {}),
    }
    return Object.freeze({ ...topic, lesson: Object.freeze(lesson) })
  }

  const slides = slideWeeks[topic.unit]
  if (slides) return Object.freeze({ ...topic, lesson: Object.freeze(slideLesson(slides, topic.id)) })

  const lesson = {
    intro: outline.summary,
    focusAreas: outline.focus,
    keywords: outline.keywords,
    sourcePage: outline.sourcePage,
    accent: accentAt(unit.order - 1),
    ...guideLesson(topic.unit),
    sourceNote: [exam.units[topic.unit].scope === 'out' ? OUT_NOTE : PARTIAL_NOTE, outline.sourceNote].filter(Boolean).join(' '),
  }
  return Object.freeze({ ...topic, title: unit.title, lesson: Object.freeze(lesson) })
}))

export const psd200 = {
  id: course.id,
  terms: course.terms,
  units: course.units,
  topics,
  study,
  exam,
  docs: [],
  slides: {
    decks: { w01: 'psd200Week1' },
    byTopic: Object.fromEntries(
      Object.entries(week1TopicConfig).map(([topicId, config]) => [topicId, config.slides]),
    ),
  },
  provenance: course.provenance,
}
