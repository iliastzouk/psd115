/**
 * PSD200 — επιμελημένο study dataset.
 *  - w01: από τις διαφάνειες 1–41 της εβδομάδας.
 *  - w02, w04–w12: μόνο ό,τι τεκμηριώνει ο Οδηγός Μελέτης, μέχρι να προστεθούν οι παρουσιάσεις.
 *  - w03, w13: κενές· εκτός εξεταστέας ύλης (exam.js).
 */
import { course } from './course.js'
import { week1Categories, week1Flashcards, week1QuizQuestions, week1ExamQuestions } from './units/w01.js'
import { guideWeeks } from './units/guideWeeks.js'

const weeks = Object.values(guideWeeks)
const categories = [...week1Categories, ...weeks.map((week) => week.category)]
const labels = new Map(categories.map((category) => [category.id, category.label]))

function unitStudy(id) {
  if (id === 'w01') return { categories: week1Categories, exam: week1ExamQuestions }
  const week = guideWeeks[id]
  return week ? { categories: [week.category], exam: week.examQuestions } : { categories: [], exam: [] }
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
