import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { courseFinalExam, coursePlanDate, courseUnitWords, currentTermId } from '../core/routing/navigation.js'
import { studyPath } from '../core/routing/paths.js'
import { termScope } from '../core/routing/scope.js'
import { daysBetween, localDate } from '../core/study/studyPlan.js'
import { examCourses, examCourse } from '../core/study/termCourses.js'
import { useTermPlan } from '../hooks/useTermPlan.js'
import { daysText, examTime, longDate, shortDate, unknownDateText } from '../components/examDisplay.js'
import { daySummary } from '../components/planDisplay.js'
import PlanTasks from '../components/PlanTasks.jsx'
import SectionCard from '../components/SectionCard.jsx'

const text = 'text-sm text-slate-700 dark:text-slate-200'

/** Τα μαθήματα που μοιράζονται το πρόγραμμα με το `courseId`: του τρέχοντος εξαμήνου ή, αν δεν ανήκει εκεί, μόνο αυτό. */
function sharedCourses(courseId) {
  const term = currentTermId() ? examCourses(currentTermId()) : []
  if (term.some((course) => course.courseId === courseId)) return term
  const date = coursePlanDate(courseId)
  return date ? [examCourse({ courseId, date })] : []
}

/** Οι μέρες ενός μαθήματος μέσα στο κοινό πρόγραμμα (`/study/today?scope=<μάθημα>`), για μάθημα που δηλώνει `exam` στο manifest. */
export default function StudyPlan({ courseId, today = localDate(new Date()) }) {
  const { courses, plan } = useTermPlan(useMemo(() => sharedCourses(courseId), [courseId]), today)
  const course = courses.find((item) => item.courseId === courseId)
  const finalExam = courseFinalExam(courseId)
  const words = courseUnitWords(courseId)
  if (!course) return <p className={text} data-testid="study-plan">Η ημερομηνία της εξέτασης δεν έχει καταχωριστεί ακόμα.</p>

  const daysLeft = daysBetween(today, course.examDate)
  const own = plan.days.map((day) => ({ date: day.date, tasks: day.tasks.filter((task) => task.courseId === courseId) })).filter((day) => day.tasks.length)
  const now = own.find((day) => day.date === today)
  const rest = own.filter((day) => day.date > today)

  return (
    <div className="space-y-5" data-testid="study-plan">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Πρόγραμμα ως την εξέταση</h1>
        {finalExam ? (
          <p className={`${text} mt-1`}>
            {longDate(finalExam.date)}{finalExam.time ? `, ${examTime(finalExam.time)}` : ''}
            {daysLeft > 0 ? `. Απομένουν ${daysText(daysLeft)}.` : null}
            {daysLeft === 0 ? '. Είναι σήμερα, καλή επιτυχία!' : null}
            {daysLeft < 0 ? '. Η εξέταση έχει γίνει.' : null}
          </p>
        ) : <p className={`${text} mt-1`}>{unknownDateText(course.exam, daysLeft > 0 ? 'plan' : 'past')}</p>}
        {courses.length > 1 ? (
          <Link to={studyPath('today', termScope(currentTermId()))} className="mt-2 inline-flex items-center min-h-[44px] text-sm font-medium text-teal-800 dark:text-teal-200 underline underline-offset-4">
            Όλα τα μαθήματα σήμερα
          </Link>
        ) : null}
      </div>

      {daysLeft >= 0 && own.length ? (
        <SectionCard title={`Σήμερα, ${shortDate(today)}`}>
          {now ? <PlanTasks course={course} tasks={now.tasks} testid="plan-today" /> : (
            <p className={text} data-testid="plan-today">Σήμερα η μέρα ανήκει σε άλλα μαθήματα. Αυτό συνεχίζει {shortDate(rest[0].date)}.</p>
          )}
        </SectionCard>
      ) : null}

      <SectionCard title={`Διαβασμένες ${words.many}: ${course.doneCount} από ${course.units.length}`}>
        <p className={text}>
          Μια {words.one} μετρά ως διαβασμένη όταν δεις όλες τις κάρτες της και τσεκάρεις όλο τον «Έλεγχο μελέτης» στα θέματά της. {Object.values(course.exam.units).some((unit) => unit.reviewTopic) ? 'Οι σελίδες «Επανάληψη» δεν μετρούν εδώ: είναι για τις μέρες επανάληψης. ' : ''}Αν χάσεις μια μέρα, το πρόγραμμα ξαναμοιράζεται μόνο του.
        </p>
      </SectionCard>

      {rest.length ? (
        <SectionCard title="Επόμενες ημέρες">
          {courses.length > 1 ? <p className={`${text} mb-2`}>Μόνο οι μέρες που έχουν αυτό το μάθημα. Οι υπόλοιπες ανήκουν στα άλλα.</p> : null}
          <ol className="divide-y divide-slate-200 dark:divide-slate-700" data-testid="plan-days">
            {rest.map((day) => (
              <li key={day.date} className="flex gap-4 py-2.5 text-sm">
                <span className="w-24 shrink-0 font-medium text-slate-900 dark:text-white tabular-nums">{shortDate(day.date)}</span>
                <span className="text-slate-700 dark:text-slate-200">{daySummary(day.tasks, course)}</span>
              </li>
            ))}
          </ol>
        </SectionCard>
      ) : null}
    </div>
  )
}
