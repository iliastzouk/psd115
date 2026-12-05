/**
 * PSD200 — επιμελημένο study dataset.
 * Οι κάρτες, τα κουίζ και οι ερωτήσεις ανάπτυξης της 1ης εβδομάδας
 * βασίζονται στις διαφάνειες 1–41. Οι υπόλοιπες εβδομάδες παραμένουν κενές.
 */
import { course } from './course.js'
import {
  week1Categories,
  week1Flashcards,
  week1QuizQuestions,
  week1ExamQuestions,
} from './units/w01.js'

const unitIds = course.units.map((unit) => unit.id)

export const study = {
  categories: week1Categories,
  unitCategories: Object.fromEntries(
    unitIds.map((id) => [id, id === 'w01' ? week1Categories : []]),
  ),
  flashcards: week1Flashcards,
  quizQuestions: week1QuizQuestions,
  getCategoryLabel: (categoryId) => week1Categories.find((category) => category.id === categoryId)?.label ?? categoryId,
  examQuestions: Object.fromEntries(
    unitIds.map((id) => [id, () => (id === 'w01' ? week1ExamQuestions : [])]),
  ),
}
