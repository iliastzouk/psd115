import { useMemo } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useRouteIdentity } from '../core/routing/hooks.js'
import { getTopic, getUnit } from '../core/routing/catalog.js'
import GenericTopicLesson from './GenericTopicLesson.jsx'

/**
 * Adapter for topics whose lesson data is held directly in the course manifest.
 * Existing course-specific UI remains free to provide its own adapter.
 */
export default function GenericManifestTopicPage() {
  const identity = useRouteIdentity()
  const context = useOutletContext()
  const topic = getTopic(identity.courseId, identity.topicId)
  const unit = getUnit(identity.courseId, identity.unitId)
  const lesson = topic?.lesson ?? {}
  const topicForRenderer = useMemo(() => ({ ...topic, ...lesson }), [topic, lesson])
  const topicFlashcards = useMemo(() => {
    const ids = new Set((lesson.flashcards ?? []).map((card) => typeof card === 'string' ? card : card.id))
    return (context.flashcards ?? []).filter((card) => ids.has(card.id))
  }, [context.flashcards, lesson.flashcards])

  if (!topic || !unit) return null

  return (
    <GenericTopicLesson
      key={topic.id}
      topic={topicForRenderer}
      topicFlashcards={topicFlashcards}
      onMarkFlashSeen={context.markFlashSeen}
      categoryLabel={context.getCategoryLabel}
      quizQuestions={context.quizQuestions ?? []}
      unitLabel={unit.label}
      accent={lesson.accent ?? 'sky'}
      checklistIdPrefix={`manifest-${identity.courseId}-${topic.id}`}
      slideSectionBody={null}
      showFlashcards={Boolean(lesson.flashcards?.length)}
    />
  )
}
