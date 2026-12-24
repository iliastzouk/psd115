/**
 * PSD200 — επιμελημένο study dataset.
 *  - w01: από τις διαφάνειες 1–41 της εβδομάδας.
 *  - w02, w04–w12: από ολόκληρη την παρουσίαση της εβδομάδας, με συμπληρώματα από Οδηγό και τηλεσυναντήσεις.
 *  - κάθε εβδομάδα εντός ύλης κλείνει με το υλικό της επανάληψής της, από τις σημειώσεις της διδάσκουσας.
 *  - w03, w13: κενές· εκτός εξεταστέας ύλης (exam.js).
 */
import { course } from './course.js'
import { topics } from './topics.js'
import { week1Categories, week1Flashcards, week1QuizQuestions, week1ExamQuestions } from './units/w01.js'
import { slideWeeks } from './units/slideWeeks.js'
import { reviews } from './review/index.js'

const week1 = { categories: week1Categories, flashcards: week1Flashcards, quizQuestions: week1QuizQuestions, examQuestions: week1ExamQuestions }
const NO_MATERIAL = { categories: [], flashcards: [], quizQuestions: [], examQuestions: [] }

/** Το υλικό μιας εβδομάδας: πρώτα των θεμάτων της, μετά των σελίδων επανάληψης, με τη σειρά του topics.js. */
function unitStudy({ id }) {
  const week = id === 'w01' ? week1 : slideWeeks[id] ?? NO_MATERIAL
  const reviewed = topics.filter((topic) => topic.unit === id && topic.id in reviews).map((topic) => reviews[topic.id])
  return {
    categories: [...week.categories, ...reviewed.map((review) => review.category)],
    flashcards: [...week.flashcards, ...reviewed.flatMap((review) => review.flashcards)],
    quizQuestions: [...week.quizQuestions, ...reviewed.flatMap((review) => review.quizQuestions)],
    examQuestions: [...week.examQuestions, ...reviewed.flatMap((review) => review.examQuestions)],
  }
}

const byUnit = course.units.map((unit) => [unit.id, unitStudy(unit)])
const all = (key) => byUnit.flatMap(([, unit]) => unit[key])
const categories = all('categories')
const labels = new Map(categories.map((category) => [category.id, category.label]))

export const study = {
  categories,
  unitCategories: Object.fromEntries(byUnit.map(([id, unit]) => [id, unit.categories])),
  flashcards: all('flashcards'),
  quizQuestions: all('quizQuestions'),
  getCategoryLabel: (categoryId) => labels.get(categoryId) ?? categoryId,
  examQuestions: Object.fromEntries(byUnit.map(([id, unit]) => [id, () => unit.examQuestions])),
}
