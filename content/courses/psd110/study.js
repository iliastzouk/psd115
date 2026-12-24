/** PSD110 — study dataset: ό,τι γράφουν οι 13 εβδομάδες (units/), χωρίς δεύτερο αντίγραφο. */
import { course } from './course.js'
import { weeks } from './units/index.js'

const list = course.units.map((unit) => weeks[unit.id])
const categories = list.flatMap((week) => week.categories)
const labels = new Map(categories.map((category) => [category.id, category.label]))

export const study = {
  categories,
  unitCategories: Object.fromEntries(course.units.map((unit) => [unit.id, weeks[unit.id].categories])),
  flashcards: list.flatMap((week) => week.flashcards),
  quizQuestions: list.flatMap((week) => week.quizQuestions),
  getCategoryLabel: (categoryId) => labels.get(categoryId) ?? categoryId,
  examQuestions: Object.fromEntries(course.units.map((unit) => [unit.id, () => weeks[unit.id].examQuestions])),
}
