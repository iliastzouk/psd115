import { useMemo } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { getContentCourse, getCourseExam } from '../core/routing/catalog.js'
import { courseFinalExam, courseUnits } from '../core/routing/navigation.js'
import { studyPath } from '../core/routing/paths.js'
import { unitScope } from '../core/routing/scope.js'
import { selectStudyMaterial } from '../core/study/scope.js'
import { buildStudyPlan, localDate, unitDone } from '../core/study/studyPlan.js'
import { daysText, examTime, longDate, shortDate } from '../components/examDisplay.js'
import SectionCard from '../components/SectionCard.jsx'

const link = 'touch-manipulation inline-flex items-center min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-600 px-3 text-sm text-teal-800 dark:text-teal-200 hover:border-teal-400'

const TASK_TITLE = {
  learn: (unit) => `Μελέτη: ${unit.label}`,
  review: (unit) => `Επανάληψη: ${unit.label}`,
  mock: () => 'Προσομοίωση εξέτασης',
  'wrap-up': () => 'Μόνο τα λάθη σου. Καμία νέα ύλη.',
}

function taskLinks(task, courseId, unit, anyUnitId) {
  const tool = (name, unitId) => studyPath(name, unitScope(courseId, unitId))
  if (task.type === 'learn') return [['Θεωρία', unit.path], ['Κάρτες', tool('flashcards', unit.unitId)], ['Κουίζ', tool('quiz', unit.unitId)]]
  if (task.type === 'review') return [['Κουίζ', tool('quiz', unit.unitId)], ['Ερωτήσεις ανάπτυξης', tool('exam', unit.unitId)]]
  if (task.type === 'mock') return [['Άνοιγμα προσομοίωσης', studyPath('exam', courseId)]]
  // Η σελίδα «Λάθη» κάθε εβδομάδας δείχνει τα λάθη ολόκληρου του μαθήματος.
  return [['Λάθη', tool('review', anyUnitId)]]
}

/** Πρόγραμμα ημερών (`/study/today?scope=<μάθημα>`), για μάθημα που δηλώνει `exam` στο manifest. */
export default function StudyPlan({ courseId, today = localDate(new Date()) }) {
  const { progress } = useOutletContext()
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
  const plan = useMemo(() => buildStudyPlan({ today, examDate: finalExam?.date ?? null, units: states }), [today, finalExam?.date, states])

  const unitById = new Map(units.map((unit) => [unit.unitId, unit]))
  const doneCount = states.filter((unit) => unit.done).length
  const [first, ...rest] = plan.days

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
      </div>

      {first ? (
        <SectionCard title={`Σήμερα, ${shortDate(first.date)}`}>
          <ul className="space-y-4" data-testid="plan-today">
            {first.tasks.length ? first.tasks.map((task) => {
              const unit = unitById.get(task.unitId)
              return (
                <li key={`${task.type}-${task.unitId ?? ''}`} className="space-y-2">
                  <p className="font-semibold text-slate-900 dark:text-white">{TASK_TITLE[task.type](unit)}</p>
                  {unit ? <p className="text-sm text-slate-700 dark:text-slate-200">{unit.title}</p> : null}
                  {task.type === 'learn' ? <p className="text-sm text-slate-700 dark:text-slate-200">{exam.units[task.unitId].reading}.</p> : null}
                  <div className="flex flex-wrap gap-2">
                    {taskLinks(task, courseId, unit, units[0].unitId).map(([label, to]) => <Link key={to} to={to} className={link}>{label}</Link>)}
                  </div>
                </li>
              )
            }) : <li className="text-sm text-slate-700 dark:text-slate-200">Σήμερα ξεκούραση, ή συνέχισε με την επόμενη ημέρα.</li>}
          </ul>
        </SectionCard>
      ) : null}

      <SectionCard title={`Διαβασμένες εβδομάδες: ${doneCount} από ${units.length}`}>
        <p className="text-sm text-slate-700 dark:text-slate-200">
          Μια εβδομάδα μετρά ως διαβασμένη όταν δεις όλες τις κάρτες της και τσεκάρεις όλο τον «Έλεγχο μελέτης» στα θέματά της. Αν χάσεις μια μέρα, το πρόγραμμα ξαναμοιράζεται μόνο του.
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
                    ? day.tasks.map((task) => <span key={`${task.type}-${task.unitId ?? ''}`} className={`block ${task.type === 'learn' ? 'font-semibold text-slate-900 dark:text-white' : ''}`}>{TASK_TITLE[task.type](unitById.get(task.unitId))}</span>)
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
