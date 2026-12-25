import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { courseFinalExam, courseIdentity, courseUnitWords } from '../core/routing/navigation.js'
import { studyPath } from '../core/routing/paths.js'
import { daysBetween, localDate } from '../core/study/studyPlan.js'
import { examCourses } from '../core/study/termCourses.js'
import { HEAVY_DAY_MINUTES } from '../core/study/termPlan.js'
import { useTermPlan } from '../hooks/useTermPlan.js'
import { daysText, examTime, longDate, shortDate, unknownDateText } from '../components/examDisplay.js'
import { courseCode, daySummary, durationText, tasksByCourse } from '../components/planDisplay.js'
import PlanTasks from '../components/PlanTasks.jsx'
import SectionCard from '../components/SectionCard.jsx'

const DAYS_SHOWN = 7
const text = 'text-sm text-slate-700 dark:text-slate-200'
const textLink = 'inline-flex items-center min-h-[44px] text-sm font-medium text-teal-800 dark:text-teal-200 underline underline-offset-4'
const dayMinutes = (day) => day.tasks.reduce((sum, task) => sum + task.minutes, 0)

function DayRows({ days, byId }) {
  return (
    <ol className="divide-y divide-slate-200 dark:divide-slate-700">
      {days.map((day) => (
        <li key={day.date} className="py-3 text-sm" data-testid="term-day">
          <p className="flex justify-between gap-3 font-semibold text-slate-900 dark:text-white tabular-nums">
            <span>{shortDate(day.date)}</span>
            {day.tasks.length ? <span className="font-normal text-slate-600 dark:text-slate-300">{durationText(dayMinutes(day))}</span> : null}
          </p>
          {day.exams.map((courseId) => <p key={courseId} className="mt-1 font-semibold text-teal-800 dark:text-teal-200">Εξέταση {courseCode(courseId)}{examHours(courseId)}</p>)}
          {tasksByCourse(day.tasks).map(({ courseId, tasks }) => (
            <p key={courseId} className="mt-1 text-slate-700 dark:text-slate-200">
              <span className="font-medium text-slate-900 dark:text-white">{courseCode(courseId)}</span> {daySummary(tasks, byId.get(courseId))}
            </p>
          ))}
        </li>
      ))}
    </ol>
  )
}

const examHours = (courseId) => {
  const time = examTime(courseFinalExam(courseId)?.time)
  return time ? `, ${time}` : ''
}

/** Το κοινό πρόγραμμα: σήμερα και κάθε επόμενη μέρα, για όλα τα μαθήματα ενός εξαμήνου που δηλώνουν την εξέτασή τους (`/study/today?scope=term:<εξάμηνο>`). */
export default function StudyToday({ termId, today = localDate(new Date()) }) {
  const { courses, plan } = useTermPlan(useMemo(() => examCourses(termId), [termId]), today)
  const byId = new Map(courses.map((course) => [course.courseId, course]))
  const [first, ...rest] = plan.days
  const groups = first ? tasksByCourse(first.tasks) : []
  const heaviest = Math.max(0, ...plan.days.map(dayMinutes))

  return (
    <div className="space-y-5" data-testid="study-today">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Τι διαβάζω σήμερα</h1>
        <p className={`${text} mt-1`}>
          {!courses.length ? 'Κανένα μάθημα αυτού του εξαμήνου δεν έχει ακόμα πρόγραμμα.' : null}
          {courses.length && !first ? 'Όλες οι εξετάσεις έχουν γίνει.' : null}
          {first ? `${longDate(today)}. ${groups.length ? `Περίπου ${durationText(dayMinutes(first))}.` : ''}` : null}
        </p>
        {heaviest > HEAVY_DAY_MINUTES ? (
          <p className={`${text} mt-2`} data-testid="plan-heavy">
            Έμεινε πολλή ύλη για τις μέρες που απομένουν: κάποιες μέρες βγαίνουν ως {durationText(heaviest)}. Αν δεν προλαβαίνεις, κράτα πρώτα το μάθημα που εξετάζεται νωρίτερα.
          </p>
        ) : null}
      </div>

      {(first?.exams ?? []).map((courseId) => (
        <SectionCard key={courseId} title={`Σήμερα εξετάζεται: ${courseCode(courseId)}${examHours(courseId)}`}>
          <p className={text}>Καλή επιτυχία!{groups.some((group) => group.courseId === courseId) ? '' : ' Δεν έχει άλλη δουλειά γι’ αυτό το μάθημα σήμερα.'}</p>
        </SectionCard>
      ))}
      {groups.map(({ courseId, tasks }) => (
        <SectionCard key={courseId} title={`${courseCode(courseId)} · ${courseIdentity(courseId).title}`}>
          <div data-testid={`today-${courseId}`}><PlanTasks course={byId.get(courseId)} tasks={tasks} /></div>
        </SectionCard>
      ))}

      {rest.length ? (
        <SectionCard title="Επόμενες ημέρες">
          <div data-testid="term-days">
            <DayRows days={rest.slice(0, DAYS_SHOWN)} byId={byId} />
            {rest.length > DAYS_SHOWN ? (
              <details className="border-t border-slate-200 dark:border-slate-700">
                <summary className={`${textLink} cursor-pointer`}>Όλες οι ημέρες ως {shortDate(rest.at(-1).date)}</summary>
                <DayRows days={rest.slice(DAYS_SHOWN)} byId={byId} />
              </details>
            ) : null}
          </div>
        </SectionCard>
      ) : null}

      {first ? (
        <SectionCard title="Εξετάσεις">
          <ul className="divide-y divide-slate-200 dark:divide-slate-700" data-testid="term-exams">
            {courses.filter((course) => course.examDate >= today).map(({ courseId, exam, examDate, units, doneCount }) => (
              <li key={courseId} className="py-3">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{courseCode(courseId)} · {courseFinalExam(courseId) ? longDate(examDate) : unknownDateText(exam, 'plan')}</p>
                <p className={text}>
                  {examDate > today ? `Απομένουν ${daysText(daysBetween(today, examDate))}. ` : 'Σήμερα. '}
                  Διαβασμένες {courseUnitWords(courseId).many}: {doneCount} από {units.length}.
                </p>
                <Link to={studyPath('today', courseId)} className={textLink}>Όλο το πρόγραμμα του {courseCode(courseId)}</Link>
              </li>
            ))}
          </ul>
        </SectionCard>
      ) : null}

      {first ? (
        <SectionCard title="Πώς μοιράζεται ο χρόνος">
          <ul className={`list-disc pl-5 space-y-1.5 ${text}`}>
            <li>Κάθε μέρα ως τρία μαθήματα: νέα ύλη από δύο, με τη σειρά που εξετάζονται, και επανάληψη.</li>
            <li>Η λίστα της ημέρας μένει ίδια ως το βράδυ. Αν χάσεις μια μέρα ή προχωρήσεις παραπάνω, από αύριο ξαναμοιράζεται μόνη της.</li>
            <li>Η παραμονή και η ημέρα κάθε εξέτασης είναι μόνο γι’ αυτήν.</li>
            <li>Ο χρόνος είναι εκτίμηση για θεωρία, κάρτες και κουίζ εδώ. Το βιβλίο και οι ερωτήσεις ανάπτυξης θέλουν επιπλέον.</li>
          </ul>
        </SectionCard>
      ) : null}
    </div>
  )
}
