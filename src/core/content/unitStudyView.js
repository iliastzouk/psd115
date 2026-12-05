/**
 * Παράγει τη σύνοψη μελέτης μιας unit από το ήδη παραγόμενο STUDY_CONTENT.
 * Pure και ανεξάρτητο από το PSD115: κοινός υπολογισμός για categories και quiz count.
 */
export function getUnitStudyView(study, unitId) {
  const unit = study?.units?.[unitId]
  if (!unit || !Array.isArray(unit.categories)) return null

  const categories = unit.categories
  const categoryIds = new Set(categories.map((category) => category.id))
  const totalQuiz = (Array.isArray(study.quizQuestions) ? study.quizQuestions : [])
    .filter((question) => categoryIds.has(question.categoryId)).length

  return Object.freeze({ categories, totalQuiz })
}
