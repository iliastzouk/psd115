import { Link } from 'react-router-dom'
import { courseIdentity } from '../core/routing/navigation.js'
import { studyPath, topicPath } from '../core/routing/paths.js'
import { unitScope } from '../core/routing/scope.js'

const link = 'touch-manipulation inline-flex items-center min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-600 px-3 text-sm text-teal-800 dark:text-teal-200 hover:border-teal-400'

/** Τίτλος μιας εργασίας του προγράμματος. */
export function taskTitle(task, units) {
  const unit = units.find((item) => item.unitId === task.unitId)
  if (task.type === 'learn') return `Μελέτη: ${unit.label}`
  if (task.type === 'review') return `Επανάληψη: ${unit.label}`
  if (task.type === 'mock') return 'Προσομοίωση εξέτασης'
  if (task.type === 'other-exam') return `Προτεραιότητα στο ${courseIdentity(task.courseId).code}: εξετάζεται πρώτο.`
  return 'Μόνο τα λάθη σου. Καμία νέα ύλη.'
}

function taskLinks(task, courseId, exam, unit, anyUnitId) {
  const page = (label, topicId) => (topicId ? [[label, topicPath(courseId, topicId)]] : [])
  const tool = (name, unitId) => studyPath(name, unitScope(courseId, unitId))
  if (task.type === 'learn') return [['Θεωρία', unit.path], ['Κάρτες', tool('flashcards', unit.unitId)], ['Κουίζ', tool('quiz', unit.unitId)]]
  if (task.type === 'review') return [...page('Σελίδα επανάληψης', exam.units[unit.unitId].reviewTopic), ['Κουίζ', tool('quiz', unit.unitId)], ['Ερωτήσεις ανάπτυξης', tool('exam', unit.unitId)]]
  if (task.type === 'mock') return [['Άνοιγμα προσομοίωσης', studyPath('exam', courseId)], ...page('Συνολική επανάληψη', exam.finalReview)]
  if (task.type === 'other-exam') return []
  // Η σελίδα «Λάθη» κάθε εβδομάδας δείχνει τα λάθη ολόκληρου του μαθήματος.
  return [['Λάθη', tool('review', anyUnitId)]]
}

/** Οι εργασίες μιας ημέρας με συνδέσμους προς το υλικό τους. */
export default function PlanTasks({ courseId, tasks, units, exam, testid }) {
  return (
    <ul className="space-y-4" data-testid={testid}>
      {tasks.length ? tasks.map((task) => {
        const unit = units.find((item) => item.unitId === task.unitId)
        const links = taskLinks(task, courseId, exam, unit, units[0].unitId)
        return (
          <li key={`${task.type}-${task.unitId ?? ''}`} className="space-y-2">
            <p className="font-semibold text-slate-900 dark:text-white">{taskTitle(task, units)}</p>
            {unit ? <p className="text-sm text-slate-700 dark:text-slate-200">{unit.title}</p> : null}
            {task.type === 'learn' ? <p className="text-sm text-slate-700 dark:text-slate-200">{exam.units[task.unitId].reading}.</p> : null}
            {links.length ? (
              <div className="flex flex-wrap gap-2">
                {links.map(([label, to]) => <Link key={to} to={to} className={link}>{label}</Link>)}
              </div>
            ) : null}
          </li>
        )
      }) : <li className="text-sm text-slate-700 dark:text-slate-200">Σήμερα ξεκούραση, ή συνέχισε με την επόμενη ημέρα.</li>}
    </ul>
  )
}
