/** Κείμενα του κοινού προγράμματος (pure). */
import { courseIdentity } from '../core/routing/navigation.js'

/** Λεπτά ως την ώρα, μετά στρογγυλά στο μισάωρο: «40 λεπτά», «1 ώρα», «2,5 ώρες». */
export function durationText(minutes) {
  if (minutes < 60) return `${minutes} λεπτά`
  const hours = Math.round(minutes / 30) / 2
  return hours === 1 ? '1 ώρα' : `${String(hours).replace('.', ',')} ώρες`
}

const joinAnd = (parts) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} και ${parts.at(-1)}` : parts[0])

/** «5η Εβδομάδα», «6η Εβδομάδα» → «5η και 6η Εβδομάδα»· ανόμοιες ετικέτες μένουν ολόκληρες. */
export function joinLabels(labels) {
  const words = labels.map((label) => label.split(' '))
  const same = labels.length > 1 && words.every((parts) => parts.length === 2 && parts[1] === words[0][1])
  return same ? `${joinAnd(words.map(([number]) => number))} ${words[0][1]}` : joinAnd(labels)
}

const labelOf = (task, course) => course.units.find((unit) => unit.id === task.unitId).label

export function taskTitle(task, course) {
  if (task.type === 'learn') return `Μελέτη: ${labelOf(task, course)}`
  if (task.type === 'review') return `Επανάληψη: ${labelOf(task, course)}`
  return task.type === 'mock' ? 'Προσομοίωση εξέτασης' : 'Τα λάθη σου'
}

/** Νέα ύλη: έγινε όταν η unit μετρά ως διαβασμένη. Επανάληψη: όταν ανοίχτηκε σήμερα το κουίζ της. */
export function taskDone(task, course) {
  const state = course.states.find((unit) => unit.id === task.unitId)
  return Boolean(state && (task.type === 'learn' ? state.doneNow : task.type === 'review' && state.openedToday))
}

/** Οι εργασίες μιας μέρας ανά μάθημα, με τη σειρά που μπαίνουν στο πρόγραμμα. */
export function tasksByCourse(tasks) {
  const groups = new Map()
  for (const task of tasks) groups.set(task.courseId, [...(groups.get(task.courseId) ?? []), task])
  return [...groups].map(([courseId, own]) => ({ courseId, tasks: own }))
}

/** Οι εργασίες ενός μαθήματος σε μία γραμμή: «Μελέτη: 2η Εβδομάδα. Επανάληψη: 5η και 6η Εβδομάδα.» */
export function daySummary(tasks, course) {
  const labels = (type) => tasks.filter((task) => task.type === type).map((task) => labelOf(task, course))
  return [
    ...tasks.filter((task) => !task.unitId).map((task) => taskTitle(task, course)),
    ...(labels('learn').length ? [`Μελέτη: ${joinLabels(labels('learn'))}`] : []),
    ...(labels('review').length ? [`Επανάληψη: ${joinLabels(labels('review'))}`] : []),
  ].map((part) => `${part}.`).join(' ')
}

export const courseCode = (courseId) => courseIdentity(courseId).code
