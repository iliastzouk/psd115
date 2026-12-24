import { Link, useOutletContext } from 'react-router-dom'
import { courseUnitWords, currentTermId, termExamCourses } from '../core/routing/navigation.js'
import { studyPath } from '../core/routing/paths.js'
import { termScope } from '../core/routing/scope.js'
import { localDate } from '../core/study/studyPlan.js'
import { useCoursePlan } from '../hooks/useCoursePlan.js'
import { daysText, examTime, longDate, shortDate } from '../components/examDisplay.js'
import PlanTasks, { taskTitle } from '../components/PlanTasks.jsx'
import SectionCard from '../components/SectionCard.jsx'

/** Πρόγραμμα ημερών (`/study/today?scope=<μάθημα>`), για μάθημα που δηλώνει `exam` στο manifest. */
export default function StudyPlan({ courseId, today = localDate(new Date()) }) {
  const { progress } = useOutletContext()
  const { exam, finalExam, units, plan, doneCount } = useCoursePlan(courseId, progress, today)
  const [first, ...rest] = plan.days
  const termId = currentTermId()
  const words = courseUnitWords(courseId)
  const together = termId ? termExamCourses(termId) : []

  return (
    <div className="space-y-5" data-testid="study-plan">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Πρόγραμμα ως την εξέταση</h1>
        {finalExam ? (
          <p className="text-sm text-slate-700 dark:text-slate-200 mt-1">
            {longDate(finalExam.date)}{finalExam.time ? `, ${examTime(finalExam.time)}` : ''}
            {plan.status === 'plan' ? `. Απομένουν ${daysText(plan.daysLeft)}.` : null}
            {plan.status === 'exam-day' ? '. Είναι σήμερα, καλή επιτυχία!' : null}
            {plan.status === 'past' ? '. Η εξέταση έχει γίνει.' : null}
          </p>
        ) : <p className="text-sm text-slate-700 dark:text-slate-200 mt-1">Η ημερομηνία της εξέτασης δεν έχει καταχωριστεί ακόμα.</p>}
        {together.length > 1 && together.some((course) => course.courseId === courseId) ? (
          <Link to={studyPath('today', termScope(termId))} className="mt-2 inline-flex items-center min-h-[44px] text-sm font-medium text-teal-800 dark:text-teal-200 underline underline-offset-4">
            Όλα τα μαθήματα σήμερα
          </Link>
        ) : null}
      </div>

      {first ? (
        <SectionCard title={`Σήμερα, ${shortDate(first.date)}`}>
          <PlanTasks courseId={courseId} tasks={first.tasks} units={units} exam={exam} testid="plan-today" />
        </SectionCard>
      ) : null}

      <SectionCard title={`Διαβασμένες ${words.many}: ${doneCount} από ${units.length}`}>
        <p className="text-sm text-slate-700 dark:text-slate-200">
          Μια {words.one} μετρά ως διαβασμένη όταν δεις όλες τις κάρτες της και τσεκάρεις όλο τον «Έλεγχο μελέτης» στα θέματά της. {Object.values(exam.units).some((unit) => unit.reviewTopic) ? 'Οι σελίδες «Επανάληψη» δεν μετρούν εδώ: είναι για τις μέρες επανάληψης. ' : ''}Αν χάσεις μια μέρα, το πρόγραμμα ξαναμοιράζεται μόνο του.
        </p>
      </SectionCard>

      {rest.length ? (
        <SectionCard title="Επόμενες ημέρες">
          <ol className="divide-y divide-slate-200 dark:divide-slate-700" data-testid="plan-days">
            {rest.map((day) => (
              <li key={day.date} className="flex gap-4 py-2.5 text-sm">
                <span className="w-24 shrink-0 font-medium text-slate-900 dark:text-white tabular-nums">{shortDate(day.date)}</span>
                <span className="text-slate-700 dark:text-slate-200">
                  {day.tasks.length
                    ? day.tasks.map((task) => <span key={`${task.type}-${task.unitId ?? ''}`} className={`block ${task.type === 'learn' ? 'font-semibold text-slate-900 dark:text-white' : ''}`}>{taskTitle(task, units)}</span>)
                    : 'Ξεκούραση'}
                </span>
              </li>
            ))}
          </ol>
        </SectionCard>
      ) : null}
    </div>
  )
}
