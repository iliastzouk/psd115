/** Κάθε θέμα δείχνει το πρωτότυπό του: ό,τι επικαλείται η θεωρία, μια κάρτα ή μια ερώτηση κουίζ ανοίγει στη σελίδα του θέματος. */
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { PPT_DECK_REGISTRY } from '../content/courses/slideDeckRegistry.js'
import { cybersec } from '../content/courses/cybersec/index.js'
import { psd110 } from '../content/courses/psd110/index.js'
import { psd125 } from '../content/courses/psd125/index.js'
import { psd200 } from '../content/courses/psd200/index.js'
import { psd210 } from '../content/courses/psd210/index.js'
import { psd215 } from '../content/courses/psd215/index.js'
import { deckSlideNumbers } from '../content/courses/studyMaterial.js'
import { getTopicDeck, getTopicSlides } from '../src/core/routing/catalog.js'

/** Εντός ύλης, αλλά χωρίς αρχείο για προβολή. Νέο θέμα εδώ μόνο με αιτία. */
const WITHOUT_ORIGINAL = {
  psd110: [
    // τηλεσυναντήσεις
    'ethics-moral-ought', 'ethics-utilitarian-decision', 'ethics-utilitarian-calculus', 'ethics-utilitarianism-kinds', 'ethics-utilitarianism-duty',
    // Αναγνωστοπούλου: δεν έχουμε το αρχείο σε μορφή που αποθηκεύεται
    'ethics-why-codes', 'ethics-code-limits', 'ethics-role-conflicts',
    // σύνθεση όλων των εβδομάδων
    'ethics-theories-compared', 'ethics-case-analysis',
  ],
}

const range = (text) => text.split(', ').flatMap((part) => {
  const [from, to = from] = part.split('–').map(Number)
  return Array.from({ length: to - from + 1 }, (_, index) => from + index)
})

/** Οι διαφάνειες της ίδιας εβδομάδας στην τελική παρένθεση ενός κειμένου. */
function cited(text, unit) {
  const source = /\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*$/.exec(text)?.[1] ?? ''
  const own = /^Διαφάνει(?:α|ες) (\d+(?:(?:–|, )\d+)*)/.exec(source)
  const week = new RegExp(`αρουσίαση ${Number(unit.slice(1))}ης εβδομάδας, διαφ\\. (\\d+(?:(?:–|, )\\d+(?![\\dη]))*)`, 'g')
  return [own, ...source.matchAll(week)].filter(Boolean).flatMap((match) => range(match[1]))
}

describe('τα πρωτότυπα φαίνονται', () => {
  for (const course of [psd110, psd125, psd200, psd210, psd215]) {
    test(`${course.id}: κάθε θέμα εντός ύλης έχει διαφάνειες ή δηλωμένη αιτία`, () => {
      const inScope = course.topics.filter((topic) => course.exam.units[topic.unit].scope !== 'out')
      const without = inScope.filter((topic) => !getTopicSlides(course.id, topic.id)).map((topic) => topic.id)
      assert.deepEqual(without.sort(), [...(WITHOUT_ORIGINAL[course.id] ?? [])].sort())
      for (const [topicId, numbers] of Object.entries(course.slides.byTopic)) {
        const deck = PPT_DECK_REGISTRY[getTopicDeck(course.id, topicId)]
        assert.ok(deck, topicId)
        assert.ok(numbers.every((n) => n >= 1 && n <= deck.totalSlides), topicId)
        assert.deepEqual(numbers.length, new Set(numbers).size, topicId)
      }
    })

    test(`${course.id}: κάθε διαφάνεια που επικαλείται ένα θέμα ανοίγει στη σελίδα του`, () => {
      const cards = new Map(course.study.flashcards.map((card) => [card.id, card.back]))
      const questions = new Map(course.study.quizQuestions.map((question) => [question.id, question.explanation]))
      for (const topic of course.topics) {
        const { sections = [], flashcards = [], lessonQuizIds = [] } = topic.lesson
        const texts = [...sections.map(({ body }) => body), ...flashcards.map((id) => cards.get(id)), ...lessonQuizIds.map((id) => questions.get(id))]
        const shown = new Set(getTopicSlides(course.id, topic.id) ?? [])
        const missing = texts.flatMap((text) => cited(text, topic.unit)).filter((n) => !shown.has(n))
        assert.deepEqual([...new Set(missing)], [], topic.id)
      }
    })
  }

  test('σύνθετη πηγή: μετρά μόνο η δική της παρουσίαση και όχι ο αριθμός τηλεσυνάντησης', () => {
    const numbers = deckSlideNumbers('Παρουσίαση 7ης εβδομάδας')
    assert.deepEqual(numbers('4–6, 9'), [4, 5, 6, 9])
    assert.deepEqual(numbers('Παρουσίαση 6ης εβδομάδας, διαφ. 7, 11 και 24· Παρουσίαση 7ης εβδομάδας, διαφ. 4, 13 και 30'), [4, 13, 30])
    assert.deepEqual(numbers('Παρουσίαση 7ης εβδομάδας, διαφ. 5, και 2η τηλεσυνάντηση'), [5])
    assert.deepEqual(numbers('Παρουσίαση 7ης εβδομάδας, διαφ. 5 και 12η τηλεσυνάντηση'), [5])
    assert.deepEqual(numbers('Οδηγός Μελέτης, σελ. 34'), [])
  })

  test('PSD200: οι σημειώσεις επανάληψης καλύπτουν τις σελίδες 2–120 χωρίς επικάλυψη', () => {
    const pages = Object.keys(psd200.slides.topicDecks).flatMap((id) => psd200.slides.byTopic[id]).sort((a, b) => a - b)
    assert.deepEqual(pages, Array.from({ length: 119 }, (_, index) => index + 2))
  })

  test('Ψηφιακή Ασφάλεια: κάθε θέμα από επίσημο έγγραφο το ανοίγει με σύνδεσμο', () => {
    const hosts = new Set(['csrc.nist.gov', 'www.rfc-editor.org', 'eur-lex.europa.eu', 'dsa.cy', 'attack.mitre.org', 'www.first.org', 'owasp.org'])
    for (const { id, lesson } of cybersec.topics) {
      if (lesson.pptRange !== 'Πηγές: βασική θεωρία') assert.ok(lesson.sourceLinks?.length, id)
      for (const { url } of lesson.sourceLinks ?? []) assert.ok(hosts.has(new URL(url).host), url)
    }
    const all = cybersec.topics.flatMap(({ lesson }) => lesson.sourceLinks ?? []).map(({ url }) => url)
    assert.ok(all.includes('https://csrc.nist.gov/pubs/sp/800/61/r2/final'))
    assert.ok(all.includes('https://csrc.nist.gov/pubs/sp/800/160/v2/r1/final'))
    assert.ok(all.includes('https://www.rfc-editor.org/rfc/rfc1812'))
  })
})
