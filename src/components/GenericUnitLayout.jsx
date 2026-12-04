import { useMemo } from 'react'
import { Outlet, useOutletContext } from 'react-router-dom'
import { useRouteIdentity } from '../core/routing/hooks.js'
import { getTopicSlides } from '../core/routing/catalog.js'
import { STUDY_CONTENT } from '../core/study/content.js'
import UnitSubNav from './UnitSubNav.jsx'
import Progress from './Progress.jsx'
import { progressScopeFor } from './progressDisplay.js'
import LessonPrevNextNav from './LessonPrevNextNav.jsx'
import WeekNextPrevNav from './WeekNextPrevNav.jsx'

/** Σε Εξέταση / Λάθη το μπλοκ «Πρόοδος» αποσπά· η ροή είναι μόνο το εργαλείο. */
const HIDE_PROGRESS_TOOLS = new Set(['exam', 'review'])

/**
 * Κοινό layout για manifest-backed units.
 * Οι κατηγορίες / ερωτήσεις προκύπτουν από το STUDY_CONTENT του course· κανένα unit/week-specific data εδώ.
 * Το προαιρετικό slideRenderer κρατά τον renderer διαφανειών ανεξάρτητο από το γενικό layout.
 */
export default function GenericUnitLayout({ courseId, unitId, slideRenderer }) {
  const ctx = useOutletContext()
  const id = useRouteIdentity()
  const study = STUDY_CONTENT[courseId]
  const unitStudy = study?.units?.[unitId]
  const categories = unitStudy?.categories ?? []
  const categoryIds = useMemo(() => new Set(categories.map((category) => category.id)), [categories])
  const totalQuiz = (study?.quizQuestions ?? []).filter((question) => categoryIds.has(question.categoryId)).length
  const progressScope = useMemo(
    () => (unitStudy ? progressScopeFor(courseId, unitId) : null),
    [courseId, unitId, unitStudy],
  )
  const onUnitHome = id.kind === 'unit'
  const onToolPage = id.kind === 'study'
  const progressExpandedByDefault = onUnitHome || onToolPage
  const showProgress = !(onToolPage && HIDE_PROGRESS_TOOLS.has(id.tool))
  const slideNumbers = id.kind === 'topic' ? getTopicSlides(courseId, id.topicId) : null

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
      {slideNumbers?.length && slideRenderer ? slideRenderer({ slideNumbers, routeKey: id.topicId }) : null}
      <Outlet context={ctx} />
      <LessonPrevNextNav />
      <WeekNextPrevNav courseId={courseId} unitId={unitId} />
    </div>
  )
}
