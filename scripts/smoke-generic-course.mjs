/**
 * Build-time smoke test της γενικής υποδομής με το συνθετικό demo-chapters.
 * Δεν το καταχωρίζει στο runtime COURSE registry και δεν εισάγει το tests/ από το src/.
 */
import { checkCourseContent } from '../src/core/content/courseContract.js'
import { deriveCatalog, deriveStudyContent, deriveTopicSlides } from '../src/core/content/registry.js'
import { getUnitStudyView } from '../src/core/content/unitStudyView.js'
import { demoChapters } from '../tests/fixtures/courses/demo-chapters/index.js'

const errors = checkCourseContent(demoChapters)
if (errors.length) throw new Error(`demo-chapters: ${errors.join('; ')}`)

const catalog = deriveCatalog([demoChapters])['demo-chapters']
const study = deriveStudyContent([demoChapters])['demo-chapters']
const slides = deriveTopicSlides([demoChapters])['demo-chapters']

if (!catalog || catalog.course.units.length !== 3 || catalog.topics.length !== 6) {
  throw new Error('demo-chapters: ο κατάλογος δεν διατήρησε τις 3 units / 6 topics')
}
if (catalog.docs.length !== 0 || Object.keys(slides).length !== 0) {
  throw new Error('demo-chapters: αναμένονταν μηδενικά docs και slides')
}

const expected = { ch1: { categories: ['demo-basics'], totalQuiz: 1 }, ch2: { categories: ['demo-kinds'], totalQuiz: 2 }, ch3: { categories: ['demo-kinds', 'demo-review'], totalQuiz: 3 } }
for (const [unitId, want] of Object.entries(expected)) {
  const view = getUnitStudyView(study, unitId)
  if (!view) throw new Error(`demo-chapters/${unitId}: λείπει το unit study view`)
  const categoryIds = view.categories.map((category) => category.id)
  if (categoryIds.join('|') !== want.categories.join('|') || view.totalQuiz !== want.totalQuiz) {
    throw new Error(`demo-chapters/${unitId}: αναμένονταν categories=${want.categories.join(',')} και quiz=${want.totalQuiz}, βρέθηκαν categories=${categoryIds.join(',')} και quiz=${view.totalQuiz}`)
  }
}

if (getUnitStudyView(study, 'missing') !== null) throw new Error('demo-chapters: άγνωστη unit πρέπει να επιστρέφει null')

console.log('✓ Generic course smoke: demo-chapters · 3 units · 6 topics · unit categories / quiz totals · χωρίς runtime registration')
