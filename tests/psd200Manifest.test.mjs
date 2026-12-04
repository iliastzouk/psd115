/**
 * PSD200 structural manifest: sourced 13-week curriculum, deliberately not active until lesson material is ready.
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { psd200 } from '../content/courses/psd200/index.js'
import { COURSES } from '../content/courses/index.js'
import { checkCourseContent } from '../src/core/content/courseContract.js'
import { deriveCatalog, deriveStudyContent } from '../src/core/content/registry.js'
import { studyGuideOutline } from '../content/courses/psd200/studyGuideOutline.js'

describe('PSD200 · δομικό manifest (χωρίς ενεργοποίηση)', () => {
  test('περνά το γενικό συμβόλαιο περιεχομένου', () => {
    assert.deepEqual(checkCourseContent(psd200), [])
  })

  test('έχει ακριβώς 13 εβδομαδιαίες units με συνεχή order', () => {
    assert.equal(psd200.units.length, 13)
    assert.deepEqual(psd200.units.map((unit) => unit.order), Array.from({ length: 13 }, (_, i) => i + 1))
    assert.deepEqual(psd200.units.map((unit) => unit.id), Array.from({ length: 13 }, (_, i) => `w${String(i + 1).padStart(2, '0')}`))
  })

  test('κάθε εβδομάδα έχει ένα canonical topic και δεν χρησιμοποιεί legacy routes/slugs', () => {
    assert.equal(psd200.topics.length, 13)
    assert.deepEqual(psd200.topics.map((topic) => topic.unit), psd200.units.map((unit) => unit.id))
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
    assert.ok(psd200.topics.every((topic) => topic.lesson?.intro && topic.lesson?.focusAreas?.length && topic.lesson?.keywords?.length))
    assert.deepEqual(psd200.topics.map((topic) => topic.lesson.sourcePage), studyGuideOutline.map((entry) => entry.sourcePage))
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

  test('δεν υπάρχουν fabricated cards / quiz / exam answers', () => {
    assert.deepEqual(psd200.study.categories, [])
    assert.deepEqual(psd200.study.flashcards, [])
    assert.deepEqual(psd200.study.quizQuestions, [])
    for (const getQuestions of Object.values(psd200.study.examQuestions)) assert.deepEqual(getQuestions(), [])
  })

  test('η δομή μπορεί να παραχθεί από registry, αλλά το PSD200 δεν είναι ακόμη στο runtime COURSES', () => {
    const catalog = deriveCatalog([psd200]).psd200
    const study = deriveStudyContent([psd200]).psd200
    assert.equal(catalog.course.units.length, 13)
    assert.deepEqual(Object.keys(study.units), psd200.units.map((unit) => unit.id))
    assert.ok(!COURSES.some((course) => course.id === 'psd200'))
    assert.deepEqual(COURSES.map((course) => course.id), ['psd115'])
  })
})
