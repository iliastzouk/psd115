/** Ψηφιακή Ασφάλεια — study dataset: ό,τι γράφουν οι 11 ενότητες (units/), χωρίς δεύτερο αντίγραφο. */
import { course } from './course.js'
import { units } from './units/index.js'

const list = course.units.map((unit) => units[unit.id])
const categories = list.flatMap((unit) => unit.categories)
const labels = new Map(categories.map((category) => [category.id, category.label]))

export const study = {
  categories,
  unitCategories: Object.fromEntries(course.units.map((unit) => [unit.id, units[unit.id].categories])),
  flashcards: list.flatMap((unit) => unit.flashcards),
  quizQuestions: list.flatMap((unit) => unit.quizQuestions),
  getCategoryLabel: (categoryId) => labels.get(categoryId) ?? categoryId,
  examQuestions: Object.fromEntries(course.units.map((unit) => [unit.id, () => units[unit.id].examQuestions])),
}
