import { Link } from 'react-router-dom'
import { courseIdentity, courseUnitWords, termExamCourses } from '../core/routing/navigation.js'
import { studyPath } from '../core/routing/paths.js'
import { sessionProgress, studyCourse } from '../core/study/session.js'
import { localDate } from '../core/study/studyPlan.js'
import { getProgressService, useProgress } from '../hooks/useProgress.js'
import { useCoursePlan } from '../hooks/useCoursePlan.js'
import { daysText, longDate, unknownDateText } from '../components/examDisplay.js'
import PlanTasks from '../components/PlanTasks.jsx'
import SectionCard from '../components/SectionCard.jsx'

function CourseToday({ courseId, progress, today }) {
  const { exam, finalExam, units, plan, doneCount } = useCoursePlan(courseId, progress, today)
  if (finalExam && plan.status === 'past') return null
  const course = courseIdentity(courseId)
  return (
    <SectionCard title={`${course.code} · ${course.title}`}>
      <div className="space-y-4" data-testid={`today-${courseId}`}>
        <p className="text-sm text-slate-700 dark:text-slate-200">
          {finalExam ? `${longDate(finalExam.date)}. ` : `${unknownDateText(exam, plan.status)} `}
          {plan.status === 'exam-day' && finalExam ? 'Η εξέταση είναι σήμερα, καλή επιτυχία!' : null}
          {plan.status === 'plan' ? `Απομένουν ${daysText(plan.daysLeft)}. Διαβασμένες ${courseUnitWords(courseId).many}: ${doneCount} από ${units.length}.` : null}
        </p>
        {plan.days.length ? <PlanTasks courseId={courseId} tasks={plan.days[0].tasks} units={units} exam={exam} /> : null}
        <Link to={studyPath('today', courseId)} className="inline-flex items-center min-h-[44px] text-sm font-medium text-teal-800 dark:text-teal-200 underline underline-offset-4">
          Όλο το πρόγραμμα του {course.code}
        </Link>
      </div>
    </SectionCard>
  )
}

/** Σήμερα, για όλα τα μαθήματα ενός εξαμήνου που δηλώνουν την εξέτασή τους (`/study/today?scope=term:<εξάμηνο>`). */
export default function StudyToday({ termId, today = localDate(new Date()) }) {
  const state = useProgress('study-today')
  const courses = termExamCourses(termId)
  return (
    <div className="space-y-5" data-testid="study-today">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Τι διαβάζω σήμερα</h1>
        <p className="text-sm text-slate-700 dark:text-slate-200 mt-1">
          {courses.length ? 'Κάθε μάθημα έχει δικό του πρόγραμμα. Αν δεν προλαβαίνεις όλα, ξεκίνα από αυτό που εξετάζεται πρώτο.' : 'Κανένα μάθημα αυτού του εξαμήνου δεν έχει ακόμα πρόγραμμα.'}
        </p>
      </div>
      {courses.map(({ courseId }) => (
        <CourseToday key={courseId} courseId={courseId} today={today} progress={sessionProgress(state, studyCourse(courseId, getProgressService().supports))} />
      ))}
    </div>
  )
}
