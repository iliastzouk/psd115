import { useMemo } from 'react'
import { getContentCourse, getCourseExam } from '../core/routing/catalog.js'
import { courseFinalExam, courseUnits, reservedExamDays } from '../core/routing/navigation.js'
import { selectStudyMaterial } from '../core/study/scope.js'
import { buildStudyPlan, unitDone } from '../core/study/studyPlan.js'

/** Το πρόγραμμα ενός μαθήματος που δηλώνει `exam`, από την πρόοδό του. Μόνο ανάγνωση. */
export function useCoursePlan(courseId, progress, today) {
  const exam = getCourseExam(courseId)
  const finalExam = courseFinalExam(courseId)
  const units = useMemo(() => courseUnits(courseId).filter((unit) => exam.units[unit.unitId].scope === 'in'), [courseId, exam])
  const states = useMemo(() => units.map(({ unitId }) => ({
    id: unitId,
    done: unitDone({
      courseId,
      cards: selectStudyMaterial({ kind: 'unit', courseId, unitId }).flashcards.map((card) => card.id),
      topics: getContentCourse(courseId).topics.filter((topic) => topic.unit === unitId).map((topic) => ({ id: topic.id, items: topic.lesson?.progressChecklist?.length ?? 0 })),
      progress,
    }),
  })), [units, courseId, progress])
  const plan = useMemo(
    () => buildStudyPlan({ today, examDate: finalExam?.date ?? null, units: states, reserved: reservedExamDays(courseId) }),
    [today, finalExam?.date, states, courseId],
  )
  return { exam, finalExam, units, plan, doneCount: states.filter((unit) => unit.done).length }
}
