/** Ιδιωτικές διαφάνειες: κλειστή λίστα αρχείων στον server, σωστή αντιστοίχιση σελίδων και τίποτα στο δημόσιο repo. */
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import slideHandler from '../api/psd200-slide.js'
import uploadHandler from '../api/psd200-upload.js'
import { PRIVATE_DECKS, privateDeckFor } from '../src/server/privateDecks.js'
import { PPT_DECK_REGISTRY } from '../content/courses/slideDeckRegistry.js'
import { psd110 } from '../content/courses/psd110/index.js'
import { deriveCatalog } from '../src/core/content/registry.js'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')

function call(handler, req) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      setHeader() {},
      status(code) { this.statusCode = code; return this },
      json(body) { resolve({ status: this.statusCode, body }) },
      end(body) { resolve({ status: this.statusCode, body }) },
    }
    handler({ headers: {}, query: {}, ...req }, res)
  })
}

describe('ιδιωτικά PDF στον server', () => {
  test('χωρίς παράμετρο δίνει το PDF της 1ης εβδομάδας του PSD200, όπως πριν', () => {
    assert.equal(privateDeckFor({}).pathname, 'psd200/week1/source.pdf')
    assert.equal(privateDeckFor({ query: {} }).pathname, 'psd200/week1/source.pdf')
    assert.equal(privateDeckFor({ query: { deck: 'psd110' } }).pathname, 'psd110/slides/source.pdf')
  })

  test('άγνωστα κλειδιά και διαδρομές δεν δίνουν αρχείο', () => {
    for (const deck of ['', 'psd999', '../secret', 'psd200/week1/source.pdf', '__proto__', 'constructor', ['psd110']]) {
      assert.equal(privateDeckFor({ query: { deck } }), null, String(deck))
    }
  })

  test('χωρίς σύνδεση κανένα PDF δεν διαβάζεται ούτε γράφεται', async () => {
    for (const deck of [...Object.keys(PRIVATE_DECKS), 'psd999']) {
      assert.equal((await call(slideHandler, { method: 'GET', query: { deck } })).status, 401)
      assert.equal((await call(slideHandler, { method: 'HEAD', query: { deck } })).status, 401)
      assert.equal((await call(uploadHandler, { method: 'POST', query: { deck } })).status, 401)
    }
    const foreign = { method: 'POST', query: { deck: 'psd110' }, headers: { origin: 'https://example.com', host: 'psd115.vercel.app' } }
    assert.equal((await call(uploadHandler, foreign)).status, 403)
  })
})

describe('αντιστοίχιση διαφανειών', () => {
  const privateDecks = Object.entries(PPT_DECK_REGISTRY).filter(([, deck]) => deck.privateDeck)

  test('κάθε ιδιωτικό deck δείχνει σε υπαρκτό αρχείο και σε κάθε σελίδα του μία φορά', () => {
    const pages = {}
    for (const [id, deck] of privateDecks) {
      assert.ok(Object.hasOwn(PRIVATE_DECKS, deck.privateDeck.key), id)
      const file = (pages[deck.privateDeck.key] ??= { total: deck.privateDeck.totalPages, seen: [] })
      assert.equal(deck.privateDeck.totalPages, file.total, id)
      for (let n = 1; n <= deck.totalSlides; n += 1) file.seen.push(deck.deckToPdfPage(n))
    }
    assert.deepEqual(Object.keys(pages).sort(), Object.keys(PRIVATE_DECKS).sort())
    for (const [key, { total, seen }] of Object.entries(pages)) {
      assert.deepEqual(seen, Array.from({ length: total }, (_, index) => index + 1), key)
    }
  })

  test('PSD110: κάθε θέμα από παρουσίαση ή σημειώσεις έχει διαφάνειες και καμία διαφάνεια δεν μένει έξω', () => {
    const { units } = deriveCatalog([psd110]).psd110.course
    for (const unit of units) {
      const topics = psd110.topics.filter((topic) => topic.unit === unit.id)
      const fromSlides = topics.filter((topic) => /^(Παρουσίαση|Σημειώσεις) κεφ\./.test(topic.lesson.pptRange))
      assert.equal(Boolean(unit.deck), fromSlides.length > 0, unit.id)
      for (const topic of topics) {
        const numbers = psd110.slides.byTopic[topic.id]
        const fromCode = Object.hasOwn(psd110.slides.topicDecks, topic.id)
        assert.equal(fromCode, /^Κώδικας ΣΨΚ/.test(topic.lesson.pptRange), topic.id)
        assert.equal(Boolean(numbers), fromCode || fromSlides.includes(topic), topic.id)
        if (numbers && !fromCode) assert.match(topic.lesson.pptRange, / · (διαφ\.|σελ\.) \d(–\d)?$/)
      }
      if (!unit.deck) continue
      const used = [...new Set(topics.flatMap((topic) => psd110.slides.byTopic[topic.id] ?? []))].sort()
      assert.deepEqual(used, Array.from({ length: PPT_DECK_REGISTRY[unit.deck].totalSlides }, (_, index) => index + 1), unit.id)
    }
  })

  test('τα αρχεία των μαθημάτων με ιδιωτικές διαφάνειες δεν υπάρχουν στο δημόσιο repo', () => {
    const files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n')
    assert.deepEqual(files.filter((file) => /psd(110|125|200|210|215).*\.(pdf|pptx?|mp4|m4a|docx?)$/i.test(file)), [])
  })
})
