import { useMemo } from 'react'
import { sessionProgress, studyCourse } from '../core/study/session.js'
import { unitStates } from '../core/study/termCourses.js'
import { buildTermPlan } from '../core/study/termPlan.js'
import { getProgressService, useProgress } from './useProgress.js'

/**
 * Το κοινό πρόγραμμα των μαθημάτων (`examCourses`) από την πρόοδό τους. Μόνο ανάγνωση.
 * @returns {{ plan: object, courses: object[] }} κάθε μάθημα με `states` (κατάσταση των units) και `doneCount`
 */
export function useTermPlan(courses, today) {
  const state = useProgress('study-plan')
  return useMemo(() => {
    const service = getProgressService()
    const list = courses.map((course) => {
      const progress = sessionProgress(state, studyCourse(course.courseId, service.supports))
      const history = state.courses[course.courseId] ? service.history(course.courseId) : null
      const states = unitStates({ course, progress, history, today })
      return { ...course, states, doneCount: states.filter((unit) => unit.doneNow).length }
    })
    return { courses: list, plan: buildTermPlan({ today, courses: list.map((course) => ({ ...course, units: course.states })) }) }
  }, [courses, state, today])
}
