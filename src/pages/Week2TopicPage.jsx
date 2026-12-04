import { useMemo } from 'react'
import { Navigate, useOutletContext } from 'react-router-dom'
import { unitPath } from '../core/routing/paths.js'
import GenericTopicLesson from '../components/GenericTopicLesson.jsx'
import { getWeek2TopicBySlug } from '../../content/courses/psd115/units/k2/index.js'
import { getCategoryLabel, quizQuestions } from '../../content/courses/psd115/questions.js'

/** Adapter της legacy διαδρομής PSD115 προς τον κοινό renderer θεμάτων. */
export default function Week2TopicPage({ slug }) {
  const topic = getWeek2TopicBySlug(slug ?? '')
  const { lessonResetKey, markFlashSeen, flashcards } = useOutletContext()
  const topicFlashcards = useMemo(
    () => (topic ? flashcards.filter((card) => card.categoryId === topic.categoryId) : []),
    [flashcards, topic],
  )

  if (!topic) return <Navigate to={unitPath('psd115', 'k2')} replace />

  return (
    <GenericTopicLesson
      key={`${lessonResetKey}-${topic.slug}`}
      topic={topic}
      topicFlashcards={topicFlashcards}
      onMarkFlashSeen={markFlashSeen}
      categoryLabel={getCategoryLabel}
      quizQuestions={quizQuestions}
      unitLabel="Εβδομάδα 2 · Μέθοδος"
      accent="sky"
      checklistIdPrefix={`w2-${topic.slug}`}
      slideSectionTitle="Διάλεξη & διαφάνειες"
      slideSectionBody="Οι διαφάνειες της ενότητας εμφανίζονται πάνω από αυτή τη σελίδα, δίπλα στο κείμενο και τις ασκήσεις."
    />
  )
}
