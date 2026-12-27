import { Link } from 'react-router-dom'
import { useRouteIdentity } from '../core/routing/hooks.js'
import { getContentCourse, getCourseExam, getTopicDeck, getTopicSlides, getUnit } from '../core/routing/catalog.js'
import { courseUnitWords, unitTopics } from '../core/routing/navigation.js'
import { unitMaterialLabel } from './examDisplay.js'
import PptSlideDeck from './PptSlideDeck.jsx'
import UnitTheory from './UnitTheory.jsx'

/** Unit landing page: όλη η θεωρία της unit, οι διαφάνειές της και τα θέματα, από το manifest. */
export default function GenericUnitHome() {
  const identity = useRouteIdentity()
  const courseId = identity.courseId
  const unitId = identity.unitId
  const content = getContentCourse(courseId)
  const unit = getUnit(courseId, unitId)
  if (!content || !unit) return null

  const examUnit = getCourseExam(courseId)?.units[unitId]
  const topics = unitTopics(courseId, unitId)
  const lessons = new Map(content.topics.map((topic) => [topic.id, topic.lesson]))
  // Μια unit μπορεί να έχει και δεύτερο αρχείο (π.χ. σημειώσεις επανάληψης): ένα παράθυρο ανά αρχείο.
  const decks = new Map()
  for (const { topicId } of topics) {
    const deckId = getTopicDeck(courseId, topicId)
    const numbers = getTopicSlides(courseId, topicId)
    if (deckId && numbers) decks.set(deckId, [...(decks.get(deckId) ?? []), ...numbers])
  }

  return (
    <section className="space-y-4 animate-[fadeIn_0.35s_ease-out]">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-300">{unit.label}</p>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">{unit.title}</h1>
        {examUnit ? <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{unitMaterialLabel(examUnit)}</p> : null}
      </div>
      <UnitTheory key={unitId} words={courseUnitWords(courseId)} topics={topics.map((topic) => ({ ...topic, lesson: lessons.get(topic.topicId) }))} />
      {[...decks].map(([deckId, numbers]) => (
        <PptSlideDeck key={deckId} slideNumbers={[...new Set(numbers)].sort((a, b) => a - b)} routeKey={unitId} deckId={deckId} />
      ))}
      <div className="grid gap-3 sm:grid-cols-2">
        {topics.map((topic) => {
          const intro = lessons.get(topic.topicId)?.intro
          return (
            <Link
              key={topic.topicId}
              to={topic.path}
              className="block h-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-sm hover:border-teal-400 transition"
            >
              <p className="text-xs font-medium text-teal-700 dark:text-teal-300">Θέμα</p>
              <h2 className="font-semibold text-slate-900 dark:text-white mt-1">{topic.title ?? topic.topicId}</h2>
              {intro ? <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 line-clamp-3">{intro}</p> : null}
            </Link>
          )
        })}
      </div>
    </section>
  )
}
