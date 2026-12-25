/**
 * Ψηφιακή Ασφάλεια: δομή, πηγές και πληρότητα του υλικού, προσομοίωση 90 λεπτών.
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { cybersec } from '../content/courses/cybersec/index.js'
import { units } from '../content/courses/cybersec/units/index.js'
import { COURSES } from '../content/courses/index.js'
import { checkCourseContent } from '../src/core/content/courseContract.js'
import { mockCounts } from '../src/core/study/mockExam.js'

const UNIT_IDS = Array.from({ length: 11 }, (_, i) => `u${String(i + 1).padStart(2, '0')}`)
/** Τι επιτρέπεται να στηρίζει μια απάντηση (docs/cybersec-sources.md). */
const SOURCE = /\((?:[^()]|\([^()]*\))*(?:NIST SP 800-\d+|RFC \d+|Οδηγία NIS2, άρθρ|Ν\. 89\(Ι\)\/2020|Κ\.Δ\.Π\. \d+\/\d+|Κανονισμός 20\d\d\/\d+|OWASP|MITRE ATT&CK|CVSS v4\.0|Common Criteria|εθνικός οδηγός για τη NIS2|ιστότοπος της Αρχής Ψηφιακής Ασφάλειας|βασική θεωρία)(?:[^()]|\([^()]*\))*\)$/
const questions = cybersec.study.quizQuestions

describe('Ψηφιακή Ασφάλεια · manifest', () => {
  test('περνά το γενικό συμβόλαιο και είναι ενεργό μάθημα', () => {
    assert.deepEqual(checkCourseContent(cybersec), [])
    assert.ok(COURSES.includes(cybersec))
  })
  test('11 ενότητες στη σειρά, με μοναδικούς τίτλους θεμάτων', () => {
    assert.deepEqual(cybersec.units.map((unit) => unit.id), UNIT_IDS)
    assert.deepEqual([...new Set(cybersec.topics.map((topic) => topic.unit))], UNIT_IDS)
    assert.equal(new Set(cybersec.topics.map((topic) => topic.title)).size, cybersec.topics.length)
  })
  test('κανένα id δεν συμπίπτει με άλλο μάθημα', () => {
    const ids = (course) => [...course.study.flashcards, ...course.study.quizQuestions, ...course.study.categories, ...course.topics].map((item) => item.id)
    const other = new Set(COURSES.filter((course) => course !== cybersec).flatMap(ids))
    assert.deepEqual(ids(cybersec).filter((id) => other.has(id)), [])
  })
  test('δημόσιο site: κανένα προσωπικό στοιχείο (e-mail, τηλέφωνο, αριθμός φακέλου)', () => {
    assert.doesNotMatch(JSON.stringify(cybersec), /[\w.]+@[\w-]+\.\w+|\+357|\b(?![01]+\b)\d{8,}\b/)
  })
})

describe('Ψηφιακή Ασφάλεια · εξέταση', () => {
  test('όλη η ύλη μέσα, 90 λεπτά, πολλαπλής επιλογής και ανάπτυξης', () => {
    assert.ok(Object.values(cybersec.exam.units).every((unit) => unit.scope === 'in' && unit.material === 'full'))
    assert.deepEqual([mockCounts(cybersec.exam), cybersec.exam.openQuestions, cybersec.exam.mock.minutes], [{ mcq: 20, tf: 0 }, 4, 90])
    assert.ok(cybersec.exam.guidance.some((line) => /δεν έχει ανακοινωθεί/.test(line)))
  })
})

describe('Ψηφιακή Ασφάλεια · υλικό ανά ενότητα', () => {
  for (const unit of UNIT_IDS) {
    test(`${unit}: επαρκές υλικό και πηγή σε κάθε απάντηση`, () => {
      const topics = cybersec.topics.filter((topic) => topic.unit === unit)
      assert.deepEqual(Object.keys(units[unit].topics), topics.map((topic) => topic.id))
      for (const { id, lesson } of topics) {
        const topic = units[unit].topics[id]
        assert.ok(topic.flashcards.length >= 7 && topic.quizQuestions.length >= 5 && topic.examQuestions.length >= 1, `${id}: ${topic.flashcards.length}/${topic.quizQuestions.length}/${topic.examQuestions.length}`)
        assert.ok(lesson.sections.length && lesson.progressChecklist.length && lesson.traps.length && lesson.pptRange, id)
        for (const section of topic.sections) assert.match(section.body, SOURCE, section.id)
        for (const card of topic.flashcards) assert.match(card.back, SOURCE, card.id)
        for (const question of topic.quizQuestions) {
          assert.match(question.explanation, SOURCE, question.id)
          assert.equal(question.type, 'mcq', question.id)
          assert.equal(new Set(question.options).size, 4, question.id)
        }
        for (const question of topic.examQuestions) assert.match(question.idealAnswer, SOURCE, question.id)
        for (const item of [...topic.flashcards, ...topic.quizQuestions, ...topic.examQuestions, ...topic.sections, ...topic.traps]) assert.ok(item.id.startsWith(`cyb-${unit}-`), item.id)
      }
    })
  }
  test('η σωστή επιλογή δεν προδίδεται από το μήκος της', () => {
    const longest = questions.filter((question) => question.options.every((option, i) => i === question.correctIndex || option.length < question.options[question.correctIndex].length))
    assert.ok(longest.length / questions.length <= 0.35, `${longest.length} από ${questions.length}`)
  })
  test('οι προθεσμίες κοινοποίησης δίνονται σωστά για Ένωση και Κύπρο', () => {
    const body = JSON.stringify(units.u10.topics['cyber-nis2-reporting'])
    assert.match(body, /NIS2: έγκαιρη προειδοποίηση 24 ώρες → κοινοποίηση 72 ώρες → τελική έκθεση 1 μήνας/)
    assert.match(body, /Κύπρος: έγκαιρη προειδοποίηση 6 ΩΡΕΣ → κοινοποίηση 72 ώρες → τελική έκθεση 1 μήνας/)
  })
})
