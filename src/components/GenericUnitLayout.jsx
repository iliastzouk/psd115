import { useMemo } from 'react'
import { Outlet, useOutletContext } from 'react-router-dom'
import { useRouteIdentity } from '../core/routing/hooks.js'
import { getTopicDeck, getTopicSlides } from '../core/routing/catalog.js'
import { STUDY_CONTENT } from '../core/study/content.js'
import { getUnitStudyView } from '../core/content/unitStudyView.js'
import UnitSubNav from './UnitSubNav.jsx'
import Progress from './Progress.jsx'
import { progressScopeFor } from './progressDisplay.js'
import LessonPrevNextNav from './LessonPrevNextNav.jsx'
import UnitNextPrevNav from './UnitNextPrevNav.jsx'
import PptSlideDeck from './PptSlideDeck.jsx'

/** Σε Εξέταση / Λάθη το μπλοκ «Πρόοδος» αποσπά· η ροή είναι μόνο το εργαλείο. */
const HIDE_PROGRESS_TOOLS = new Set(['exam', 'review'])
const EMPTY_CATEGORIES = Object.freeze([])

/**
 * Κοινό layout για manifest-backed units.
 * Οι κατηγορίες / ερωτήσεις προκύπτουν από το STUDY_CONTENT του course· κανένα unit/week-specific data εδώ.
 * Το προαιρετικό slideRenderer κρατά τον renderer διαφανειών ανεξάρτητο από το γενικό layout.
 */
export default function GenericUnitLayout({ courseId, unitId, slideRenderer }) {
  const ctx = useOutletContext()
  const id = useRouteIdentity()
  const unitStudyView = useMemo(
    () => getUnitStudyView(STUDY_CONTENT[courseId], unitId),
    [courseId, unitId],
  )
  const categories = unitStudyView?.categories ?? EMPTY_CATEGORIES
  const totalQuiz = unitStudyView?.totalQuiz ?? 0
  const progressScope = useMemo(
    () => (unitStudyView?.categories?.length ? progressScopeFor(courseId, unitId) : null),
    [courseId, unitId, unitStudyView],
  )
  const onUnitHome = id.kind === 'unit'
  const onToolPage = id.kind === 'study'
  const progressExpandedByDefault = onUnitHome || onToolPage
  const showProgress = !(onToolPage && HIDE_PROGRESS_TOOLS.has(id.tool))
  const slideNumbers = id.kind === 'topic' ? getTopicSlides(courseId, id.topicId) : null
  const deckId = id.kind === 'topic' ? getTopicDeck(courseId, id.topicId) : null

  return (
    <div className="space-y-5">
      <UnitSubNav courseId={courseId} unitId={unitId} />
      {showProgress && progressScope && (
        <Progress
          progress={ctx.progress}
          scope={progressScope}
          totalQuiz={totalQuiz}
          defaultExpanded={progressExpandedByDefault}
          categories={categories}
        />
      )}
      {slideNumbers?.length && deckId
        ? (slideRenderer
            ? slideRenderer({ slideNumbers, routeKey: id.topicId })
            : <PptSlideDeck slideNumbers={slideNumbers} routeKey={id.topicId} deckId={deckId} />)
        : null}
      <Outlet context={ctx} />
      <LessonPrevNextNav />
      <UnitNextPrevNav courseId={courseId} unitId={unitId} />
    </div>
  )
}
