import { Link } from 'react-router-dom'
import { studyPath, topicPath } from '../core/routing/paths.js'
import { unitScope } from '../core/routing/scope.js'
import { durationText, taskDone, taskTitle } from './planDisplay.js'

const link = 'touch-manipulation inline-flex items-center min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-600 px-3 text-sm text-teal-800 dark:text-teal-200 hover:border-teal-400'

function taskLinks(task, { courseId, exam, units }) {
  const page = (label, topicId) => (topicId ? [[label, topicPath(courseId, topicId)]] : [])
  const tool = (name, unitId) => studyPath(name, unitScope(courseId, unitId))
  if (task.type === 'learn') return [['Θεωρία', units.find((unit) => unit.id === task.unitId).path], ['Κάρτες', tool('flashcards', task.unitId)], ['Κουίζ', tool('quiz', task.unitId)]]
  if (task.type === 'review') return [...page('Σελίδα επανάληψης', exam.units[task.unitId].reviewTopic), ['Κουίζ', tool('quiz', task.unitId)], ['Ερωτήσεις ανάπτυξης', tool('exam', task.unitId)]]
  if (task.type === 'mock') return [['Άνοιγμα προσομοίωσης', studyPath('exam', courseId)], ...page('Συνολική επανάληψη', exam.finalReview)]
  // Η σελίδα «Λάθη» κάθε unit δείχνει τα λάθη ολόκληρου του μαθήματος.
  return [['Λάθη', tool('review', units[0].id)]]
}

/** Οι εργασίες ενός μαθήματος σε μια μέρα, με συνδέσμους προς το υλικό τους και ένδειξη για όσες έγιναν. */
export default function PlanTasks({ course, tasks, testid }) {
  return (
    <ul className="space-y-4" data-testid={testid}>
      {tasks.map((task) => {
        const unit = course.units.find((item) => item.id === task.unitId)
        const done = taskDone(task, course)
        return (
          <li key={`${task.type}-${task.unitId ?? ''}`} className="space-y-2">
            <p className="font-semibold text-slate-900 dark:text-white">
              {taskTitle(task, course)}
              <span className={`ml-2 text-sm font-medium ${done ? 'text-teal-800 dark:text-teal-200' : 'text-slate-600 dark:text-slate-300'}`}>{done ? '✓ Έγινε' : durationText(task.minutes)}</span>
            </p>
            {unit ? <p className="text-sm text-slate-700 dark:text-slate-200">{unit.title}</p> : null}
            {task.type === 'learn' ? <p className="text-sm text-slate-700 dark:text-slate-200">{course.exam.units[task.unitId].reading}.</p> : null}
            <div className="flex flex-wrap gap-2">
              {taskLinks(task, course).map(([label, to]) => <Link key={to} to={to} className={link}>{label}</Link>)}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
