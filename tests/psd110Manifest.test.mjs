/**
 * PSD110 — Εισαγωγή στην Ηθική: δομή, πηγές και πληρότητα του υλικού.
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { psd110 } from '../content/courses/psd110/index.js'
import { psd200 } from '../content/courses/psd200/index.js'
import { weeks } from '../content/courses/psd110/units/index.js'
import { COURSES } from '../content/courses/index.js'
import { checkCourseContent } from '../src/core/content/courseContract.js'

const UNIT_IDS = Array.from({ length: 13 }, (_, i) => `w${String(i + 1).padStart(2, '0')}`)
/** Επίσημες «Ερωτήσεις κατανόησης» ανά εβδομάδα: πόσες δίνει το υλικό του μαθήματος. Κάθε μία έχει πρότυπη απάντηση. */
const COMPREHENSION = { w02: 3, w03: 4, w04: 5, w05: 6, w06: 4, w07: 6, w08: 4, w09: 5, w12: 4 }
/** Τι επιτρέπεται να στηρίζει μια απάντηση. */
const SOURCE = /\((?:[^()]|\([^()]*\))*(?:Σημειώσεις κεφ\. 1|Παρουσίαση κεφ\. \d+|Rachels κεφ\. \d+|Κώδικας ΣΨΚ|Αναγνωστοπούλου, σελ\. \d+|\d+η τηλεσυνάντηση)(?:[^()]|\([^()]*\))*\)$/

describe('PSD110 · manifest', () => {
  test('περνά το γενικό συμβόλαιο και είναι ενεργό μάθημα', () => {
    assert.deepEqual(checkCourseContent(psd110), [])
    assert.ok(COURSES.includes(psd110))
  })

  test('13 εβδομάδες στη σειρά του διαγράμματος, χωρίς legacy διαδρομές', () => {
    assert.deepEqual(psd110.units.map((unit) => unit.id), UNIT_IDS)
    assert.deepEqual(psd110.units.map((unit) => unit.order), UNIT_IDS.map((_, i) => i + 1))
    assert.ok(psd110.units.every((unit) => !unit.legacy))
    assert.ok(psd110.topics.every((topic) => !('legacySlug' in topic)))
    assert.deepEqual([...new Set(psd110.topics.map((topic) => topic.unit))], UNIT_IDS)
    assert.equal(new Set(psd110.topics.map((topic) => topic.title)).size, psd110.topics.length)
  })

  test('κανένα id δεν συμπίπτει με το PSD200', () => {
    const ids = (course) => [...course.study.flashcards, ...course.study.quizQuestions, ...course.study.categories, ...course.topics].map((item) => item.id)
    const other = new Set(ids(psd200))
    assert.deepEqual(ids(psd110).filter((id) => other.has(id)), [])
  })
})

describe('PSD110 · εξεταστέα ύλη', () => {
  test('κλειστές σημειώσεις και ειλικρινής δήλωση ότι η μορφή δεν έχει ανακοινωθεί', () => {
    assert.equal(psd110.exam.closedNotes, true)
    assert.equal(psd110.exam.formatAnnounced, false)
    assert.ok(psd110.exam.guidance.some((line) => /δεν (?:έχει|έχουν) ανακοινωθεί/.test(line)))
  })
  test('ό,τι δεν έχει παρουσίαση δηλώνεται μερικό υλικό', () => {
    const partial = Object.entries(psd110.exam.units).filter(([, unit]) => unit.material === 'partial').map(([id]) => id)
    assert.deepEqual(partial, ['w13'])
    assert.ok(Object.values(psd110.exam.units).every((unit) => unit.scope === 'in'))
    for (const id of partial) {
      const topics = psd110.topics.filter((topic) => topic.unit === id)
      assert.ok(topics.every((topic) => topic.lesson.sourceNote?.length > 40), id)
    }
  })
})

describe('PSD110 · υλικό ανά εβδομάδα', () => {
  for (const unit of UNIT_IDS) {
    test(`${unit}: επαρκές υλικό και πηγή σε κάθε απάντηση`, () => {
      const topics = psd110.topics.filter((topic) => topic.unit === unit)
      const content = topics.map((topic) => weeks[unit].topics[topic.id])
      assert.deepEqual(Object.keys(weeks[unit].topics), topics.map((topic) => topic.id))
      for (const [index, topic] of content.entries()) {
        const { id, lesson } = topics[index]
        assert.ok(topic.flashcards.length >= 7 && topic.quizQuestions.length >= 5 && topic.examQuestions.length >= 1, `${id}: ${topic.flashcards.length}/${topic.quizQuestions.length}/${topic.examQuestions.length}`)
        assert.ok(lesson.sections.length && lesson.progressChecklist.length && lesson.traps.length && lesson.pptRange, id)
        for (const section of topic.sections) assert.match(section.body, SOURCE, section.id)
        for (const card of topic.flashcards) assert.match(card.back, SOURCE, card.id)
        for (const question of topic.quizQuestions) {
          assert.match(question.explanation, SOURCE, question.id)
          assert.equal(new Set(question.options).size, question.type === 'mcq' ? 4 : 2, question.id)
        }
        for (const question of topic.examQuestions) assert.match(question.idealAnswer, SOURCE, question.id)
        for (const item of [...topic.flashcards, ...topic.quizQuestions, ...topic.examQuestions, ...topic.sections, ...topic.traps]) assert.ok(item.id.startsWith(`eth-${unit}-`), item.id)
      }
      const answers = content.flatMap((topic) => topic.quizQuestions).filter((question) => question.type === 'tf').map((question) => question.correctIndex)
      const share = answers.filter((answer) => answer === 0).length / answers.length
      assert.ok(share >= 0.35 && share <= 0.65, `ισορροπία Σωστό / Λάθος: ${share}`)
    })
  }

  test('η σωστή επιλογή δεν προδίδεται από το μήκος της', () => {
    const mcq = psd110.study.quizQuestions.filter((question) => question.type === 'mcq')
    const longest = mcq.filter((question) => question.options.every((option, i) => i === question.correctIndex || option.length < question.options[question.correctIndex].length))
    assert.ok(longest.length / mcq.length <= 0.35, `${longest.length} από ${mcq.length}`)
  })

  test('κάθε επίσημη ερώτηση κατανόησης έχει πρότυπη απάντηση', () => {
    for (const [unit, count] of Object.entries(COMPREHENSION)) {
      const official = psd110.study.examQuestions[unit]().filter((question) => question.id.includes('-kat-'))
      assert.equal(official.length, count, unit)
      assert.ok(official.every((question) => question.question.startsWith('Ερώτηση κατανόησης')), unit)
    }
  })

  test('βαθμολογούμενες εργασίες: μόνο υπενθυμίσεις, και κανένα πρόσωπο του μαθήματος', () => {
    const text = JSON.stringify(psd110)
    assert.doesNotMatch(text, /(?:κύριος|κύριε|κυρία|κ\.) +[Α-ΩΆ-Ώ]|euc\.ac\.cy|bbcollab/)
    const answers = JSON.stringify([psd110.study.flashcards, psd110.study.quizQuestions, UNIT_IDS.map((id) => psd110.study.examQuestions[id]())])
    assert.doesNotMatch(answers, /[εΕ]ργασία \d+\.\d|[άΆ]σκηση \d+\.\d/)
  })
})
