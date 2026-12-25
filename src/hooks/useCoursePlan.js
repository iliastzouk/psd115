import { useMemo } from 'react'
import { getContentCourse, getCourseExam } from '../core/routing/catalog.js'
import { courseFinalExam, coursePlanDate, courseUnits, reservedExamDays } from '../core/routing/navigation.js'
import { selectStudyMaterial } from '../core/study/scope.js'
import { buildStudyPlan, unitDone, unitRequirements } from '../core/study/studyPlan.js'

/** Το πρόγραμμα ενός μαθήματος που δηλώνει `exam`, από την πρόοδό του. Μόνο ανάγνωση. */
export function useCoursePlan(courseId, progress, today) {
  const exam = getCourseExam(courseId)
  const finalExam = courseFinalExam(courseId)
  const planDate = coursePlanDate(courseId)
  const units = useMemo(() => courseUnits(courseId).filter((unit) => exam.units[unit.unitId].scope === 'in'), [courseId, exam])
  const states = useMemo(() => units.map(({ unitId }) => ({
    id: unitId,
    done: unitDone({
      courseId,
      ...unitRequirements({ exam, unitId, cards: selectStudyMaterial({ kind: 'unit', courseId, unitId }).flashcards, topics: getContentCourse(courseId).topics }),
      progress,
    }),
  })), [units, exam, courseId, progress])
  const plan = useMemo(
    () => buildStudyPlan({ today, examDate: planDate, units: states, reserved: reservedExamDays(courseId) }),
    [today, planDate, states, courseId],
  )
  return { exam, finalExam, units, plan, doneCount: states.filter((unit) => unit.done).length }
}
