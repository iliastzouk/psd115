/**
 * PSD200 — επιμελημένο study dataset.
 *  - w01: από τις διαφάνειες 1–41 της εβδομάδας.
 *  - w02, w05–w12: από ολόκληρη την παρουσίαση της εβδομάδας, με συμπληρώματα από Οδηγό και τηλεσυναντήσεις.
 *  - w04: μόνο ό,τι τεκμηριώνει ο Οδηγός Μελέτης, μέχρι να διαβαστεί η παρουσίασή της.
 *  - w03, w13: κενές· εκτός εξεταστέας ύλης (exam.js).
 */
import { course } from './course.js'
import { week1Categories, week1Flashcards, week1QuizQuestions, week1ExamQuestions } from './units/w01.js'
import { guideWeeks } from './units/guideWeeks.js'
import { slideWeeks } from './units/slideWeeks.js'

const weekById = { ...guideWeeks, ...slideWeeks }
const weekCategories = (week) => week.categories ?? [week.category]
const weeks = course.units.map((unit) => weekById[unit.id]).filter(Boolean)
const categories = [...week1Categories, ...weeks.flatMap(weekCategories)]
const labels = new Map(categories.map((category) => [category.id, category.label]))

function unitStudy(id) {
  if (id === 'w01') return { categories: week1Categories, exam: week1ExamQuestions }
  const week = weekById[id]
  return week ? { categories: weekCategories(week), exam: week.examQuestions } : { categories: [], exam: [] }
}
const byUnit = course.units.map((unit) => [unit.id, unitStudy(unit.id)])

export const study = {
  categories,
  unitCategories: Object.fromEntries(byUnit.map(([id, unit]) => [id, unit.categories])),
  flashcards: [...week1Flashcards, ...weeks.flatMap((week) => week.flashcards)],
  quizQuestions: [...week1QuizQuestions, ...weeks.flatMap((week) => week.quizQuestions)],
  getCategoryLabel: (categoryId) => labels.get(categoryId) ?? categoryId,
  examQuestions: Object.fromEntries(byUnit.map(([id, unit]) => [id, () => unit.exam])),
}
