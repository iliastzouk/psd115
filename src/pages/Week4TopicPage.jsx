import { useMemo } from 'react'
import { Navigate, useOutletContext } from 'react-router-dom'
import { unitPath } from '../core/routing/paths.js'
import GenericTopicLesson from '../components/GenericTopicLesson.jsx'
import { getWeek4TopicBySlug } from '../../content/courses/psd115/units/k4/index.js'
import { getCategoryLabel, quizQuestions } from '../../content/courses/psd115/questions.js'

/** Adapter της legacy διαδρομής PSD115 προς τον κοινό renderer θεμάτων. */
export default function Week4TopicPage({ slug }) {
  const topic = getWeek4TopicBySlug(slug ?? '')
  const { lessonResetKey, markFlashSeen, flashcards } = useOutletContext()
  const topicFlashcards = useMemo(
    () => (topic ? flashcards.filter((card) => card.categoryId === topic.categoryId) : []),
    [flashcards, topic],
  )

  if (!topic) return <Navigate to={unitPath('psd115', 'k4')} replace />

  return (
    <GenericTopicLesson
      key={`${lessonResetKey}-${topic.slug}`}
      topic={topic}
      topicFlashcards={topicFlashcards}
      onMarkFlashSeen={markFlashSeen}
      categoryLabel={getCategoryLabel}
      quizQuestions={quizQuestions}
      unitLabel="Εβδομάδα 4 · Αίσθηση & αντίληψη"
      accent="violet"
      checklistIdPrefix={`w4-${topic.slug}`}
      slideSectionTitle="Διάλεξη (K4 · PPT)"
      slideSectionBody={`Οι διαφάνειες της ενότητας εμφανίζονται πάνω από αυτή τη σελίδα. ${topic.pptRange}.`}
    />
  )
}
