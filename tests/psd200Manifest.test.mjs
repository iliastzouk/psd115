/**
 * PSD200 structural manifest and sourced Week 1 study content.
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { psd200 } from '../content/courses/psd200/index.js'
import { COURSES } from '../content/courses/index.js'
import { checkCourseContent } from '../src/core/content/courseContract.js'
import { deriveCatalog, deriveStudyContent, deriveTopicSlides } from '../src/core/content/registry.js'
import { studyGuideOutline } from '../content/courses/psd200/studyGuideOutline.js'
import { slideWeeks } from '../content/courses/psd200/units/slideWeeks.js'
import { reviews } from '../content/courses/psd200/review/index.js'
import { PPT_DECK_REGISTRY } from '../content/courses/slideDeckRegistry.js'

/** Οι εβδομάδες από παρουσίαση (μορφή slideWeek): πλήθος διαφανειών του αρχείου και θεμάτων. */
const SLIDE_WEEKS = {
  w02: { slides: 37, topics: 8 },
  w04: { slides: 52, topics: 6 },
  w05: { slides: 52, topics: 5 },
  w06: { slides: 39, topics: 5 },
  w07: { slides: 48, topics: 5 },
  w08: { slides: 46, topics: 5 },
  w09: { slides: 57, topics: 4 },
  w10: { slides: 51, topics: 4 },
  w11: { slides: 40, topics: 5 },
  w12: { slides: 46, topics: 5 },
}
const FROM_PRESENTATION = ['w01', ...Object.keys(SLIDE_WEEKS)]

/** Οι σελίδες επανάληψης: εβδομάδα → σελίδες της στις σημειώσεις της διδάσκουσας (οι απαντήσεις του αυτοελέγχου είναι στις 121–125). */
const REVIEW_PAGES = {
  w01: [2, 10], w02: [11, 20], w04: [21, 31], w05: [32, 39], w06: [40, 49], w07: [50, 59],
  w08: [60, 68], w09: [69, 78], w10: [79, 89], w11: [90, 100], w12: [101, 112],
}
const reviewId = (unit) => `week-${Number(unit.slice(1))}-review`
const isReview = (topic) => topic.id in reviews
/** Τα θέματα μιας εβδομάδας χωρίς τις σελίδες επανάληψης. */
const weekTopics = (unit) => psd200.topics.filter((topic) => topic.unit === unit && !isReview(topic))
const ofReview = (id) => /^(w\d\d|total)-rev-/.test(id)

describe('PSD200 · δομικό manifest και περιεχόμενο 1ης εβδομάδας', () => {
  test('περνά το γενικό συμβόλαιο περιεχομένου', () => {
    assert.deepEqual(checkCourseContent(psd200), [])
  })

  test('έχει ακριβώς 13 εβδομαδιαίες units με συνεχή order', () => {
    assert.equal(psd200.units.length, 13)
    assert.deepEqual(psd200.units.map((unit) => unit.order), Array.from({ length: 13 }, (_, i) => i + 1))
    assert.deepEqual(psd200.units.map((unit) => unit.id), Array.from({ length: 13 }, (_, i) => `w${String(i + 1).padStart(2, '0')}`))
  })

  test('κάθε εβδομάδα έχει τουλάχιστον ένα canonical topic και όσες έχουν παρουσίαση χωρίζονται σε θέματα', () => {
    const expected = Object.fromEntries(psd200.units.map(({ id }) => [id, id === 'w01' ? 9 : SLIDE_WEEKS[id]?.topics ?? 1]))
    const actual = Object.fromEntries(psd200.units.map(({ id }) => [id, weekTopics(id).length]))
    assert.deepEqual(actual, expected)
    assert.equal(new Set(psd200.topics.map((topic) => topic.title)).size, psd200.topics.length)
    assert.deepEqual([...new Set(psd200.topics.map((topic) => topic.unit))], psd200.units.map((unit) => unit.id))
    assert.ok(psd200.units.every((unit) => !unit.legacy))
    assert.ok(psd200.topics.every((topic) => !('legacySlug' in topic)))
  })

  test('η 14η εβδομάδα δεν καταχωρίζεται ως μονάδα ύλης', () => {
    assert.ok(!psd200.units.some((unit) => unit.order === 14))
  })

  test('ο study-guide outline καλύπτει τις 13 εβδομάδες και αντιστοιχεί ένα προς ένα στα canonical units', () => {
    assert.equal(studyGuideOutline.length, 13)
    assert.deepEqual(studyGuideOutline.map((entry) => entry.unit), psd200.units.map((unit) => unit.id))
    assert.ok(studyGuideOutline.every((entry) => Number.isInteger(entry.sourcePage) && entry.sourcePage >= 10))
    assert.ok(studyGuideOutline.every((entry) => entry.summary.length > 80 && entry.focus.length > 0 && entry.keywords.length > 0))
  })

  test('η ταξινόμηση θεωριών της εβδομάδας 2 και η ασυμφωνία στόχου της εβδομάδας 7 τεκμηριώνονται', () => {
    assert.match(studyGuideOutline.find((entry) => entry.unit === 'w02').sourceNote, /πέντε.*τέσσερις/)
    assert.match(studyGuideOutline.find((entry) => entry.unit === 'w02').sourceNote, /δύο επίπεδα ταξινόμησης/)
    assert.match(studyGuideOutline.find((entry) => entry.unit === 'w07').sourceNote, /βρεφική ηλικία/)
  })

  test('κάθε topic έχει τίτλο και source-backed manifest lesson outline', () => {
    assert.ok(psd200.topics.every((topic) => typeof topic.title === 'string' && topic.title.length > 0))
    const outlined = psd200.topics.filter((topic) => !FROM_PRESENTATION.includes(topic.unit))
    assert.ok(outlined.every((topic) => topic.lesson?.intro && topic.lesson?.focusAreas?.length && topic.lesson?.keywords?.length))
    assert.deepEqual(outlined.map((topic) => topic.lesson.sourcePage), studyGuideOutline.filter((entry) => !FROM_PRESENTATION.includes(entry.unit)).map((entry) => entry.sourcePage))
  })

  test('η 1η εβδομάδα έχει εννέα αυτοτελή μαθήματα και όλο το υλικό μελέτης κατανέμεται χωρίς απώλειες', () => {
    const week1 = weekTopics('w01')
    assert.equal(week1.length, 9)
    assert.ok(week1.every((topic) => topic.lesson.sections.length === 1))
    assert.equal(week1.reduce((sum, topic) => sum + topic.lesson.flashcards.length, 0), 42)
    assert.equal(week1.reduce((sum, topic) => sum + topic.lesson.lessonQuizIds.length, 0), 24)
    assert.equal(week1.reduce((sum, topic) => sum + (topic.lesson.examQuestions?.length ?? 0), 0), 9)
    assert.equal(new Set(week1.flatMap((topic) => topic.lesson.flashcards)).size, 42)
    assert.equal(new Set(week1.flatMap((topic) => topic.lesson.lessonQuizIds)).size, 24)
    assert.ok(week1.every((topic) => topic.lesson.sections[0].title && topic.lesson.sections[0].body))
    assert.ok(week1.flatMap((topic) => topic.lesson.flashcards).every((id) => psd200.study.flashcards.some((card) => card.id === id)))
    assert.ok(week1.flatMap((topic) => topic.lesson.lessonQuizIds).every((id) => psd200.study.quizQuestions.some((question) => question.id === id)))
  })

  test('οι εβδομάδες εκτός εξεταστέας ύλης (w03, w13) μένουν outline και το δηλώνουν', () => {
    for (const id of ['w03', 'w13']) {
      assert.deepEqual(psd200.study.unitCategories[id], [])
      assert.deepEqual(psd200.study.examQuestions[id](), [])
      assert.deepEqual(psd200.exam.units[id], { scope: 'out' })
      assert.match(psd200.topics.find((topic) => topic.unit === id).lesson.sourceNote, /^Εκτός ύλης της τελικής εξέτασης/)
    }
  })

  test('κάθε εβδομάδα εντός ύλης έχει πλήρες υλικό από την παρουσίασή της', () => {
    const inScope = Object.entries(psd200.exam.units).filter(([, unit]) => unit.scope === 'in')
    assert.equal(inScope.length, 11)
    assert.ok(inScope.every(([, unit]) => unit.material === 'full'))
    assert.match(psd200.exam.units.w04.reading, /κεφ\. 4 .*κεφ\. 5, σελ\. 221–237/)
  })

  test('ο πίνακας των εβδομάδων από παρουσίαση συμφωνεί με το μάθημα και με την ετικέτα «πλήρες υλικό»', () => {
    assert.deepEqual(Object.keys(slideWeeks), Object.keys(SLIDE_WEEKS))
    const full = Object.entries(psd200.exam.units).filter(([, unit]) => unit.material === 'full').map(([id]) => id)
    assert.deepEqual(full, FROM_PRESENTATION)
  })

  for (const [unit, { slides: total }] of Object.entries(SLIDE_WEEKS)) {
    test(`${unit}: όλες οι διαφάνειες μία φορά και κάθε απάντηση δηλώνει την πηγή της`, () => {
      const topics = weekTopics(unit)
      const content = topics.map((topic) => slideWeeks[unit].topics[topic.id])
      assert.deepEqual(Object.keys(slideWeeks[unit].topics), topics.map((topic) => topic.id))
      assert.deepEqual(content.flatMap((topic) => topic.slides).sort((a, b) => a - b), Array.from({ length: total }, (_, i) => i + 1))

      const source = /\(.*(διαφάνει(α|ες) \d+|Οδηγός Μελέτης, σελ\. \d+).*\)$/i
      const own = (list) => list.filter((item) => item.id.startsWith(`${unit}-`) && !ofReview(item.id)).map((item) => item.id)
      for (const [index, topic] of content.entries()) {
        const { lesson, id } = topics[index]
        assert.ok(topic.flashcards.length >= 7 && topic.quizQuestions.length >= 5 && topic.examQuestions.length >= 1, id)
        assert.ok(lesson.sections.length && lesson.progressChecklist.length, id)
        for (const card of topic.flashcards) assert.match(card.back, source, card.id)
        for (const question of topic.quizQuestions) assert.match(question.explanation, source, question.id)
        for (const question of topic.examQuestions) assert.match(question.idealAnswer, source, question.id)
        // Κάθε παραπομπή σε διαφάνεια της εβδομάδας («Διαφάνεια», με κεφαλαίο) δείχνει διαφάνεια που υπάρχει στην παρουσίαση.
        const refs = JSON.stringify(topic).match(/Διαφάνει(?:α|ες) [\d–, ]+/g).flatMap((ref) => ref.match(/\d+/g).map(Number))
        assert.ok(refs.every((slide) => slide >= 1 && slide <= total), id)
        for (const question of topic.quizQuestions) assert.equal(new Set(question.options).size, question.type === 'mcq' ? 4 : 2, question.id)
      }
      // Τίποτα της εβδομάδας δεν μένει έξω από τα θέματά της.
      assert.deepEqual(topics.flatMap((topic) => topic.lesson.flashcards), own(psd200.study.flashcards))
      assert.deepEqual(topics.flatMap((topic) => topic.lesson.lessonQuizIds), own(psd200.study.quizQuestions))
      const answers = psd200.study.quizQuestions.filter((q) => q.id.startsWith(`${unit}-`) && q.type === 'tf').map((q) => q.correctIndex)
      const share = answers.filter((answer) => answer === 0).length / answers.length
      assert.ok(share >= 0.35 && share <= 0.65, `ισορροπία Σωστό / Λάθος: ${share}`)
      // Ό,τι έγραφε «συμπλήρωσε από την παρουσίαση» έχει πια συμπληρωθεί.
      assert.doesNotMatch(JSON.stringify(content), /Συμπλήρωσε από την παρουσίαση/)
    })
  }

  test('κάθε εβδομάδα εντός ύλης κλείνει με τη σελίδα επανάληψής της και η 12η με τη συνολική', () => {
    assert.deepEqual(Object.keys(REVIEW_PAGES), FROM_PRESENTATION)
    assert.deepEqual(Object.keys(reviews), [...FROM_PRESENTATION.map(reviewId), 'total-review'])
    for (const unit of psd200.units.map(({ id }) => id)) {
      const ids = psd200.topics.filter((topic) => topic.unit === unit).map((topic) => topic.id)
      const expected = !(unit in REVIEW_PAGES) ? [] : unit === 'w12' ? [reviewId(unit), 'total-review'] : [reviewId(unit)]
      assert.deepEqual(ids.filter((id) => id in reviews), expected, unit)
      assert.deepEqual(expected.length ? ids.slice(-expected.length) : [], expected, `${unit}: τελευταία στη σειρά`)
    }
  })

  for (const [id, review] of Object.entries(reviews)) {
    test(`${id}: υλικό αυτοελέγχου με τη σελίδα των σημειώσεων σε κάθε στοιχείο`, () => {
      const topic = psd200.topics.find((item) => item.id === id)
      const [from, to] = id === 'total-review' ? [2, 120] : REVIEW_PAGES[topic.unit]
      const { lesson } = topic
      assert.match(lesson.pptRange, /^Σημειώσεις επανάληψης, σελ\. \d+–\d+$/)
      if (id !== 'total-review') assert.equal(review.pages, `${from}–${to}`)
      assert.ok(psd200.study.unitCategories[topic.unit].includes(review.category))

      const texts = [
        ...review.sections.map((section) => section.body),
        ...review.flashcards.map((card) => card.back),
        ...review.quizQuestions.map((question) => question.explanation),
        ...review.examQuestions.map((question) => question.idealAnswer),
      ]
      for (const text of texts) {
        const source = text.match(/ \(Σημειώσεις επανάληψης, σελ\. ([\d–, και]+)\)$/)
        assert.ok(source, text.slice(-80))
        const pages = source[1].match(/\d+/g).map(Number)
        assert.ok(pages.every((page) => (page >= from && page <= to) || (page >= 121 && page <= 125)), `${id}: σελ. ${source[1]}`)
      }

      assert.ok(review.flashcards.length >= 10 && review.quizQuestions.length >= 8 && review.examQuestions.length === 1, id)
      assert.ok(review.traps.length && review.memoryHackLines.length && review.progressChecklist.length, id)
      assert.deepEqual(lesson.flashcards, review.flashcards.map((card) => card.id))
      assert.deepEqual(lesson.lessonQuizIds, review.quizQuestions.map((question) => question.id))
      assert.ok([...lesson.flashcards, ...lesson.lessonQuizIds].every(ofReview))
      for (const question of review.quizQuestions) assert.equal(new Set(question.options).size, question.type === 'mcq' ? 4 : 2, question.id)
      const answers = review.quizQuestions.filter((question) => question.type === 'tf').map((question) => question.correctIndex)
      assert.ok(answers.includes(0) && answers.includes(1), `${id}: και Σωστό και Λάθος`)
    })
  }

  test('όλο το υλικό επανάληψης υπάρχει στο study και σε ισορροπία Σωστό / Λάθος', () => {
    const all = Object.values(reviews)
    const expected = (key) => all.flatMap((review) => review[key]).map((item) => item.id).sort()
    assert.deepEqual(psd200.study.flashcards.map((card) => card.id).filter(ofReview).sort(), expected('flashcards'))
    assert.deepEqual(psd200.study.quizQuestions.map((question) => question.id).filter(ofReview).sort(), expected('quizQuestions'))
    const answers = all.flatMap((review) => review.quizQuestions).filter((question) => question.type === 'tf').map((question) => question.correctIndex)
    const share = answers.filter((answer) => answer === 0).length / answers.length
    assert.ok(share >= 0.35 && share <= 0.65, `ισορροπία Σωστό / Λάθος: ${share}`)
  })

  test('οι ηλικίες των σταδίων του Freud υπάρχουν στο μάθημα, με την πηγή τους', () => {
    const { lesson } = psd200.topics.find((topic) => topic.id === 'freud-erikson')
    assert.ok(!('sourceNote' in lesson))
    assert.match(lesson.sections.find((section) => section.id === 'w02-s-compare-stages').body, /φαλλικό από το 3ο ως το 6ο.*Σημειώσεις επανάληψης, σελ\. 13\)$/s)
  })

  test('οι τέσσερις μεγάλες θεωρίες ακολουθούν την παρουσίαση και δηλώνεται η διαφορά από τον Οδηγό', () => {
    const card = (id) => psd200.study.flashcards.find((item) => item.id === id).back
    assert.match(card('w02-fc-06'), /συμπεριφορική/)
    assert.doesNotMatch(card('w02-fc-06'), /κοινωνική μάθηση/)
    assert.match(card('w02-fc-15'), /Οδηγός.*κοινωνική μάθηση/)
  })

  test('η 1η εβδομάδα αντιστοιχίζει κάθε θεματική στις αντίστοιχες διαφάνειες του ίδιου deck', () => {
    const catalog = deriveCatalog([psd200]).psd200
    const slides = deriveTopicSlides([psd200]).psd200
    assert.equal(catalog.course.units.find((unit) => unit.id === 'w01').deck, 'psd200Week1')
    assert.deepEqual(slides['developmental-psychology-intro'], [1, 2, 3, 4, 8, 9, 10, 11])
    assert.deepEqual(slides['development-periods-domains'], [12, 13, 14, 15])
    assert.deepEqual(slides['victor-aveyron'], [5, 6, 7, 40])
    assert.deepEqual(slides['history-childhood-study'], [16, 17, 18, 19, 20, 21, 22, 23, 24])
    assert.deepEqual(slides['four-developmental-issues'], [25, 26, 27, 28, 29, 30])
    assert.deepEqual(slides['research-aims-quality'], [31, 32, 33])
    assert.deepEqual(slides['research-methods-experiment'], [34, 35])
    assert.deepEqual(slides['correlation-research-designs'], [36, 37])
    assert.deepEqual(slides['developmental-research-ethics'], [38, 39, 41])
    const week1 = psd200.topics.filter((topic) => topic.unit === 'w01' && topic.id !== 'week-1-review').map((topic) => slides[topic.id])
    assert.equal(week1.length, 9)
    assert.deepEqual(week1.flat().sort((a, b) => a - b), Array.from({ length: 41 }, (_, index) => index + 1))
    assert.equal(PPT_DECK_REGISTRY.psd200Week1.totalSlides, 41)
    assert.equal(PPT_DECK_REGISTRY.psd200Week1.privateDeck.key, 'psd200-w01')
  })

  test('ο lesson validator απορρίπτει λανθασμένη σελίδα πηγής ή άγνωστα ids quiz', () => {
    const badPage = {
      ...psd200,
      topics: psd200.topics.map((topic, index) => index === 0
        ? { ...topic, lesson: { ...topic.lesson, sourcePage: 0 } }
        : topic),
    }
    assert.match(checkCourseContent(badPage).join('\\n'), /sourcePage πρέπει να είναι θετικός ακέραιος/)

    const badQuizRef = {
      ...psd200,
      topics: psd200.topics.map((topic, index) => index === 0
        ? { ...topic, lesson: { ...topic.lesson, lessonQuizIds: ['missing-question'] } }
        : topic),
    }
    assert.match(checkCourseContent(badQuizRef).join('\\n'), /άγνωστη ερώτηση κουίζ «missing-question»/)
  })

  test('η δομή και το study content εκτίθενται από το ενεργό runtime registry', () => {
    const catalog = deriveCatalog([psd200]).psd200
    const study = deriveStudyContent([psd200]).psd200
    assert.equal(catalog.course.units.length, 13)
    assert.deepEqual(Object.keys(study.units), psd200.units.map((unit) => unit.id))
    assert.ok(COURSES.some((course) => course.id === 'psd200'))
    assert.deepEqual(COURSES.map((course) => course.id), ['psd115', 'psd200', 'psd110', 'psd215', 'psd210', 'psd125', 'cybersec'])
  })
})
