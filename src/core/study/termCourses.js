/** Τα μαθήματα του κοινού προγράμματος: units εντός ύλης με εκτίμηση χρόνου, και η κατάστασή τους από την πρόοδο (pure). */
import { toGlobalId } from '../academic/ids.js'
import { getContentCourse, getCourseExam } from '../routing/catalog.js'
import { courseUnits, termExamCourses } from '../routing/navigation.js'
import { mockCounts } from './mockExam.js'
import { selectStudyMaterial } from './scope.js'
import { unitDone, unitRequirements } from './studyPlan.js'
import { mockMinutes, unitMinutes } from './termPlan.js'
import { progressBefore, unitDays } from './unitHistory.js'

/** Οι units εντός ύλης ενός μαθήματος, με ό,τι χρειάζεται για να μετρήσουν ως διαβασμένες (`cards`, `topics`). */
export function planUnits(courseId) {
  const exam = getCourseExam(courseId)
  const { topics } = getContentCourse(courseId)
  return courseUnits(courseId).filter(({ unitId }) => exam.units[unitId].scope === 'in').map((unit) => {
    const { flashcards, quizQuestions } = selectStudyMaterial({ kind: 'unit', courseId, unitId: unit.unitId })
    return {
      ...unit,
      id: unit.unitId,
      minutes: unitMinutes({ topics: topics.filter((topic) => topic.unit === unit.unitId), cards: flashcards.length, questions: quizQuestions.length }),
      items: [...flashcards, ...quizQuestions].map((item) => toGlobalId(courseId, item.id)),
      ...unitRequirements({ exam, unitId: unit.unitId, cards: flashcards, topics }),
    }
  })
}

/** Ένα μάθημα του προγράμματος, από την ημερομηνία της εξέτασής του. */
export function examCourse({ courseId, date }) {
  const exam = getCourseExam(courseId)
  const { mcq, tf } = mockCounts(exam)
  return { courseId, examDate: date, exam, mockMinutes: mockMinutes({ closed: mcq + tf, open: exam.openQuestions, minutes: exam.mock?.minutes }), units: planUnits(courseId) }
}

/** Τα μαθήματα ενός εξαμήνου που εξετάζονται, με τη σειρά που εξετάζονται. */
export const examCourses = (termId) => termExamCourses(termId).map(examCourse)

/**
 * Η κατάσταση των units ενός μαθήματος σήμερα.
 * @returns {{ id: string, minutes: number, done: boolean, days: string[], doneNow: boolean, openedToday: boolean }[]}
 *   done, days = πριν από σήμερα (από εκεί βγαίνει το πρόγραμμα)· doneNow, openedToday = τι έγινε ως τώρα
 */
export function unitStates({ course, progress, history, today }) {
  const before = progressBefore({ history, progress, date: today })
  const unitOf = new Map(course.units.flatMap((unit) => unit.items.map((item) => [item, unit.id])))
  const days = unitDays(history, (item) => unitOf.get(item))
  const done = ({ cards, topics }, snapshot) => unitDone({ courseId: course.courseId, cards, topics, progress: snapshot })
  return course.units.map((unit) => ({
    id: unit.id,
    minutes: unit.minutes,
    done: done(unit, before),
    days: (days[unit.id] ?? []).filter((date) => date < today),
    doneNow: done(unit, progress),
    openedToday: (days[unit.id] ?? []).includes(today),
  }))
}
