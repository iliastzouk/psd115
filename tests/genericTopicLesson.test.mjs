/**
 * Structural contract του GenericTopicLesson και των PSD115 adapters.
 * Η πραγματική απόδοση / αλληλεπίδραση ελέγχεται επίσης από browser smoke και το 81-page snapshot.
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const component = read('src/components/GenericTopicLesson.jsx')

describe('GenericTopicLesson · κοινό contract', () => {
  test('δεν εξαρτάται από συγκεκριμένο μάθημα, εβδομάδα ή deck', () => {
    assert.ok(!component.includes('psd115'), 'no PSD115 reference')
    assert.doesNotMatch(component, /PPT_SLIDES_BY_ROUTE|pptDeckRegistry|WEEK[1-4]_/)
    assert.match(component, /Generic lesson renderer for manifest-backed topics/)
    assert.match(component, /ACCENTS =/)
  })

  test('καλύπτει τις προαιρετικές ενότητες του topic contract', () => {
    for (const token of [
      'topic.intro',
      'topic.sections?.map',
      'topic.traps?.length',
      'topic.memoryHackLines?.length',
      'topic.lessonQuizIds',
      'topic.progressChecklist',
      'topic.examQuestions?.length',
      'slideSectionTitle',
      'slideSectionBody',
    ]) assert.ok(component.includes(token), token)
    assert.match(component, /shuffleQuestionOptions/)
    assert.match(component, /useTopicChecklist/)
  })

  test('οι κάρτες διατηρούν τη σειρά που δηλώνει το topic και τα mini quizzes φιλτράρονται με lessonQuizIds', () => {
    assert.match(component, /topic\.flashcards/)
    assert.match(component, /order\.map\(\(id\) => byId\[id\]\)\.filter\(Boolean\)/)
    assert.match(component, /byId\.get\(id\)\)\.filter\(Boolean\)/)
  })

  test('κάθε checkbox έχει label συνδεδεμένο με το ίδιο id', () => {
    const idExpression = '-chk-${index}'
    assert.equal(component.split(idExpression).length - 1, 2)
    assert.match(component, /htmlFor=\{\x60\$\{checklistIdPrefix/)
  })

  for (const [week, accent] of [[2, 'sky'], [3, 'emerald'], [4, 'violet']]) {
    test(`Week${week} adapter περνά το topic στο κοινό renderer με σταθερό checklist prefix`, () => {
      const adapter = read(`src/pages/Week${week}TopicPage.jsx`)
      assert.match(adapter, /import GenericTopicLesson from/)
      assert.match(adapter, /<GenericTopicLesson/)
      const checklistPrefix = 'checklistIdPrefix={`w' + week + '-${topic.slug}`}'
      for (const prop of ['topic={topic}', 'topicFlashcards={topicFlashcards}', 'onMarkFlashSeen={markFlashSeen}', 'categoryLabel={getCategoryLabel}', 'quizQuestions={quizQuestions}', `accent="${accent}"`, checklistPrefix]) {
        assert.ok(adapter.includes(prop), `Week${week}: ${prop}`)
      }
      assert.ok(adapter.includes('slideSectionTitle='))
      assert.ok(adapter.includes('slideSectionBody='))
      assert.ok(adapter.includes('unitLabel='))
    })
  }
})
