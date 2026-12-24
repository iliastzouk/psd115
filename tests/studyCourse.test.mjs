/**
 * Φάση 5 — μελέτη και εμφάνιση προόδου ανά μάθημα (επίπεδο Α, I1–I5). Από τη Φάση 6a πάνω στη νέα υποδομή προόδου.
 *
 *  I1  το μάθημα της συνεδρίας από τη διαδρομή· τρεις ρητές καταστάσεις:
 *        ready        περιεχόμενο + πρόοδος από το service
 *        no-content   χωρίς περιεχόμενο μελέτης (άγνωστο μάθημα)
 *        no-progress  με περιεχόμενο αλλά χωρίς υποστήριξη προόδου από το service
 *      εκτός ready: κενή πρόοδος μόνο για ανάγνωση· καμία εγγραφή, καμία αλλαγή στα δεδομένα PSD115
 *  I2  κατηγορίες / ετικέτες / ερωτήσεις από το STUDY_CONTENT του μαθήματος· κανένα κρυφό fallback στο PSD115
 *  I4  guard: απευθείας imports από content/courses/psd115/ μόνο σε ρητή allowlist
 *  I5  ισοδυναμία για το PSD115 (k1, k2, όλο το μάθημα, ετικέτες wrongBook)
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { TXN_KEY } from '../src/core/progress/transaction.js'
import { applyChecklistUpdate } from '../src/hooks/useProgress.js'
import { STUDY_CONTENT } from '../src/core/study/content.js'
import { scopedProgress } from '../src/components/progressDisplay.js'
import * as psd115Questions from '../content/courses/psd115/questions.js'
import * as session from '../src/core/study/session.js'
import * as display from '../src/components/progressDisplay.js'
import { studyContentAdapters } from '../src/core/progress/adapters/studyContent.js'
import { EVENTS_KEY, STATE_KEY, fakeStorage, service } from './helpers/progressFixtures.mjs'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
// Φάση 6a: η πρόοδος του PSD115 στη νέα μορφή — ίδια δεδομένα με το production fixture της Φάσης 4, ως πραγματικά events
// (21 κάρτες της k1, μία λάθος απάντηση της k2 με την εγγραφή της στο wrongBook, δύο checklists).
const SAMPLE = JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures/study-progress.sample.json'), 'utf8'))
const INIT = { [EVENTS_KEY]: JSON.stringify(SAMPLE.events), [STATE_KEY]: JSON.stringify(SAMPLE.state) }
const storage = () => fakeStorage(INIT)
const serviceOn = (s) => service(s, { adapters: studyContentAdapters() })

/** Spy: ποιες ενέργειες έφτασαν στο service (forCourse + ενέργεια). */
function spied(svc, log) {
  return {
    ...svc,
    refresh: () => (log.push(['refresh']), svc.refresh()),
    forCourse(courseId) {
      const a = svc.forCourse(courseId)
      const wrap = (name) => (...args) => (log.push([name, courseId, ...args]), a[name](...args))
      return { markCardSeen: wrap('markCardSeen'), answerQuestion: wrap('answerQuestion'), clearWrongBook: wrap('clearWrongBook'), removeWrong: wrap('removeWrong'), setChecklist: wrap('setChecklist') }
    },
  }
}

// Μάθημα με περιεχόμενο αλλά χωρίς πρόοδο στο service. Επίτηδες με ids ΚΑΡΤΑΣ/ΕΡΩΤΗΣΗΣ που υπάρχουν και στο PSD115:
// χωρίς τον έλεγχο, μια ενέργεια εδώ θα γραφόταν στην πρόοδο του PSD115.
const DEMO = Object.freeze({
  demo: Object.freeze({
    flashcards: [{ id: 'fc-freud-1', categoryId: 'demo-cat', front: 'F', back: 'B' }],
    quizQuestions: [{ id: 'q-def-1', categoryId: 'demo-cat', question: 'Q', options: ['A', 'B'], correctIndex: 0, explanation: 'E' }],
    categories: [{ id: 'demo-cat', label: 'Δοκιμαστική κατηγορία' }],
    getCategoryLabel: (id) => (id === 'demo-cat' ? 'Δοκιμαστική κατηγορία' : id),
    units: { u1: { categories: [{ id: 'demo-cat', label: 'Δοκιμαστική κατηγορία' }], examQuestions: () => [] } },
  }),
})

const wrong = { uid: 'u-phase5', question: 'Q', explanation: 'E', userLabel: 'A', correctLabel: 'B' }
/** Όλες οι ενέργειες της συνεδρίας μία φορά, με ids που υπάρχουν στο PSD115. */
function runAll(actions) {
  const PROD_UID = SAMPLE.state['progress:wrongbook:psd115'].entries[0].uid
  return [
    actions.markCardSeen('fc-freud-1'),
    actions.answer({ questionId: 'q-def-1', ok: false, wrong }),
    actions.answer({ questionId: 'q-def-1', ok: true }),
    actions.removeWrong(PROD_UID),
    actions.clearWrongBook(),
  ]
}
function assertUntouched(s, svc, before) {
  assert.deepEqual(s.writes, [], 'καμία εγγραφή/διαγραφή στο storage')
  assert.deepEqual(s.dump(), INIT, 'τα κλειδιά byte-identical')
  assert.equal(TXN_KEY in s.dump(), false, 'κανένα σημάδι')
  assert.equal(svc.getSnapshot(), before, 'το snapshot του service ίδιο αντικείμενο')
}

describe('Φάση 5 I1 — καταστάσεις μαθήματος', () => {
  test('psd115 με το service του psd115 → ready, περιεχόμενο από το STUDY_CONTENT', () => {
    const c = session.studyCourse('psd115', 'psd115')
    assert.equal(c.status, 'ready')
    assert.equal(c.canRecord, true)
    assert.equal(c.courseId, 'psd115')
    assert.equal(c.content.flashcards, STUDY_CONTENT.psd115.flashcards)
    assert.equal(c.content.quizQuestions, STUDY_CONTENT.psd115.quizQuestions)
    assert.equal(c.content.categories, STUDY_CONTENT.psd115.categories)
    assert.ok(Object.isFrozen(c))
  })

  test('PSD200 με περιεχόμενο αλλά χωρίς service → no-progress και οι κάρτες του ίδιου μαθήματος', () => {
    const c = session.studyCourse('psd200', 'psd115')
    assert.equal(c.status, 'no-progress')
    assert.equal(c.canRecord, false)
    assert.equal(c.courseId, 'psd200')
    assert.deepEqual([c.content.flashcards.length, c.content.quizQuestions.length, c.content.categories.length], [780, 530, 69])
    assert.equal(c.content.flashcards[0].id, 'w01-fc-01')
    assert.notEqual(c.content.getCategoryLabel('w01-overview'), 'Εβδ.1 — Βασικές έννοιες')
  })

  test('άγνωστο ή κενό μάθημα → no-content (ποτέ fallback στο PSD115)', () => {
    for (const id of ['nope', 'psd999', '', undefined, null]) {
      const c = session.studyCourse(id, 'psd115')
      assert.equal(c.status, 'no-content', String(id))
      assert.equal(c.content.flashcards.length, 0)
    }
  })

  test('μάθημα με περιεχόμενο που δεν το εξυπηρετεί το service → no-progress (διακριτό από το no-content)', () => {
    const c = session.studyCourse('demo', 'psd115', DEMO)
    assert.equal(c.status, 'no-progress')
    assert.equal(c.canRecord, false)
    assert.equal(c.content.flashcards, DEMO.demo.flashcards)
    assert.equal(c.content.getCategoryLabel('demo-cat'), 'Δοκιμαστική κατηγορία')
    // Το ίδιο περιεχόμενο με service του ίδιου μαθήματος → ready.
    assert.equal(session.studyCourse('demo', 'demo', DEMO).status, 'ready')
  })

  test('ειδοποίηση: μόνο στο no-progress, ότι η πρόοδος ΔΕΝ αποθηκεύεται', () => {
    assert.equal(session.studyCourseNotice(session.studyCourse('psd115', 'psd115')), null)
    assert.match(session.studyCourseNotice(session.studyCourse('psd200', 'psd115')), /δεν αποθηκεύεται/)
    const msg = session.studyCourseNotice(session.studyCourse('demo', 'psd115', DEMO))
    assert.match(msg, /δεν αποθηκεύεται/)
    assert.doesNotMatch(msg, /αποθηκεύτηκε/)
  })
})

describe('Φάση 5 I1 — πρόοδος της συνεδρίας', () => {
  test('ready → το snapshot του service (ίδιο αντικείμενο)', () => {
    const svc = serviceOn(storage())
    const state = svc.getSnapshot()
    assert.equal(session.sessionProgress(state, session.studyCourse('psd115', svc.supports)), state.courses.psd115)
  })

  test('no-content / no-progress → κενή, παγωμένη πρόοδος του ίδιου μαθήματος· όχι του PSD115', () => {
    const svc = serviceOn(storage())
    const state = svc.getSnapshot()
    assert.equal(state.courses.psd115.wrongBook.length, 1, 'το fixture έχει λάθος στο PSD115')
    for (const c of [session.studyCourse('nope', 'psd115'), session.studyCourse('demo', 'psd115', DEMO)]) {
      const p = session.sessionProgress(state, c)
      assert.notEqual(p, state.courses.psd115)
      assert.equal(p.courseId, c.courseId)
      assert.deepEqual([p.quizAnswered, p.quizCorrect, p.flashcardSeenIds.length, p.wrongBook.length], [0, 0, 0, 0])
      assert.deepEqual([p.byGroup, p.checklists], [{}, {}])
      assert.ok(Object.isFrozen(p) && Object.isFrozen(p.wrongBook) && Object.isFrozen(p.flashcardSeenIds) && Object.isFrozen(p.byGroup))
      assert.throws(() => p.wrongBook.push(1))
    }
  })
})

describe('Φάση 5 I1 — ενέργειες της συνεδρίας', () => {
  test('ready (psd115): κάθε ενέργεια → forCourse(psd115) του service (Φάση 6a, χωρίς recorder) — και αποθηκεύεται', () => {
    const s = storage()
    const log = []
    const svc = serviceOn(s)
    const actions = session.createStudyActions({ course: session.studyCourse('psd115', svc.supports), service: spied(svc, log) })
    assert.equal(actions.markCardSeen('fc-freud-1'), true)
    assert.equal(actions.answer({ questionId: 'q-def-1', ok: false, wrong }), true)
    assert.equal(actions.removeWrong('u-phase5'), true)
    assert.equal(actions.clearWrongBook(), true)
    assert.deepEqual(log.map((x) => x.slice(0, 2)), [['markCardSeen', 'psd115'], ['answerQuestion', 'psd115'], ['removeWrong', 'psd115'], ['clearWrongBook', 'psd115']])
    assert.deepEqual(log[1][2], { questionId: 'q-def-1', ok: false, wrong })
    const p = svc.getSnapshot().courses.psd115
    assert.ok(p.flashcardSeenIds.includes('psd115/fc-freud-1'))
    assert.deepEqual([p.quizAnswered, p.wrongBook], [2, []])
  })

  test('ready (psd200): πρόοδος 1ης εβδομάδας αποθηκεύεται χωριστά από το PSD115', () => {
    const s = storage()
    const log = []
    const svc = serviceOn(s)
    const before = svc.getSnapshot()
    const actions = session.createStudyActions({ course: session.studyCourse('psd200', svc.supports), service: spied(svc, log) })
    assert.equal(actions.markCardSeen('w01-fc-01'), true)
    assert.equal(actions.answer({ questionId: 'w01-q-01', ok: true }), true)
    assert.deepEqual(log.map((x) => x.slice(0, 2)), [['markCardSeen', 'psd200'], ['answerQuestion', 'psd200']])
    const after = svc.getSnapshot()
    assert.ok(after.courses.psd200.flashcardSeenIds.includes('psd200/w01-fc-01'))
    assert.deepEqual([after.courses.psd200.quizAnswered, after.courses.psd200.quizCorrect], [1, 1])
    assert.deepEqual(after.courses.psd115, before.courses.psd115, 'το PSD115 μένει αμετάβλητο')
    assert.ok(s.dump()[EVENTS_KEY].includes('psd200/w01-fc-01'))
  })

  test('no-progress (ids που υπάρχουν στο PSD115): καμία εγγραφή, καμία αλλαγή στο PSD115', () => {
    const s = storage()
    const log = []
    const svc = serviceOn(s)
    const before = svc.getSnapshot()
    const actions = session.createStudyActions({ course: session.studyCourse('demo', svc.supports, DEMO), service: spied(svc, log) })
    assert.deepEqual(runAll(actions), [false, false, false, false, false])
    assert.deepEqual(log, [])
    assertUntouched(s, svc, before)
  })

  test('checklist άλλου μαθήματος: ούτε refresh, ούτε εγγραφή στο PSD115', () => {
    const s = storage()
    const svc = serviceOn(s)
    const before = svc.getSnapshot()
    const log = []
    // Υπαρκτό topic του PSD115 (pavlov): χωρίς τον έλεγχο, θα γραφόταν στο checklist του PSD115.
    const r = applyChecklistUpdate({ service: spied(svc, log), courseId: 'psd999', topicId: 'pavlov', length: 9, next: (p) => p.map(() => true) })
    assert.equal(r, false)
    assert.deepEqual(log, [])
    assertUntouched(s, svc, before)
  })
})

describe('Φάση 5 I2 / I5 — περιεχόμενο από το STUDY_CONTENT, ισοδυναμία PSD115', () => {
  test('STUDY_CONTENT.psd115: κατηγορίες και ετικέτες του μαθήματος', () => {
    assert.equal(STUDY_CONTENT.psd115.categories, psd115Questions.CATEGORIES)
    assert.equal(STUDY_CONTENT.psd115.categories.length, 49)
    for (const c of psd115Questions.CATEGORIES) assert.equal(STUDY_CONTENT.psd115.getCategoryLabel(c.id), c.label)
    assert.equal(STUDY_CONTENT.psd115.getCategoryLabel('άγνωστη'), 'άγνωστη')
  })

  test('ετικέτα wrongBook του fixture (ίδιο λάθος με το production fixture): ίδια με πριν', () => {
    const svc = serviceOn(storage())
    const c = session.studyCourse('psd115', svc.supports)
    const [w] = session.sessionProgress(svc.getSnapshot(), c).wrongBook
    assert.equal(w.group, 'w2-variables')
    assert.equal(c.content.getCategoryLabel(w.group), 'Εβδ.2 — Μεταβλητές & συσχέτιση')
  })

  test('σελίδα προόδου: όλο το PSD115 = 49 κατηγορίες / 208 ερωτήσεις· k2 = κατηγορίες της k2', () => {
    const ready = session.studyCourse('psd115', 'psd115')
    const all = display.progressPageView({ kind: 'progress', scope: { kind: 'course', courseId: 'psd115' }, courseId: 'psd115' }, ready)
    assert.equal(all.categories, psd115Questions.CATEGORIES)
    assert.equal(all.totalQuiz, 208)
    assert.deepEqual([all.scope.kind, all.scope.courseId], ['course', 'psd115'])
    const k2 = display.progressPageView({ kind: 'progress', scope: { kind: 'unit', courseId: 'psd115', unitId: 'k2' }, courseId: 'psd115', unitId: 'k2' }, ready)
    assert.equal(k2.categories, psd115Questions.WEEK2_CATEGORIES)
    const k2ids = new Set(psd115Questions.WEEK2_CATEGORIES.map((x) => x.id))
    assert.equal(k2.totalQuiz, psd115Questions.quizQuestions.filter((q) => k2ids.has(q.categoryId)).length)
    assert.deepEqual([k2.scope.kind, k2.scope.cardIds.length], ['unit', 56])

    // Τιμές από τα events του fixture (ίδια δεδομένα με το production fixture της Φάσης 4).
    const p = serviceOn(storage()).getSnapshot().courses.psd115
    const k1 = display.progressPageView({ kind: 'progress', scope: { kind: 'unit', courseId: 'psd115', unitId: 'k1' }, courseId: 'psd115', unitId: 'k1' }, ready)
    assert.deepEqual(scopedProgress(p, k1.scope), { quizCorrect: 0, quizAnswered: 0, seenCards: 21, totalCards: 94 })
    assert.deepEqual(scopedProgress(p, k2.scope), { quizCorrect: 0, quizAnswered: 1, seenCards: 0, totalCards: 56 })
    assert.deepEqual(scopedProgress(p, all.scope), { quizCorrect: 0, quizAnswered: 1, seenCards: 21, totalCards: 198 })
  })

  test('σελίδα προόδου δεύτερου μαθήματος (ready): κατηγορίες, ερωτήσεις και κάρτες ΜΟΝΟ αυτού του μαθήματος', () => {
    const ready = session.studyCourse('demo', 'demo', DEMO)
    for (const [scope, unitId] of [[{ kind: 'course', courseId: 'demo' }], [{ kind: 'unit', courseId: 'demo', unitId: 'u1' }, 'u1']]) {
      const v = display.progressPageView({ kind: 'progress', scope, courseId: 'demo', unitId }, ready, DEMO)
      assert.equal(v.kind, 'ok', scope.kind)
      assert.deepEqual(v.categories, DEMO.demo.categories)
      assert.equal(v.totalQuiz, 1)
      assert.deepEqual([v.scope.courseId, [...v.scope.cardIds], [...v.scope.groupIds]], ['demo', ['fc-freud-1'], ['demo-cat']])
    }
    assert.deepEqual(display.courseCategories('demo', DEMO), DEMO.demo.categories)
  })

  test('σελίδα προόδου: μάθημα χωρίς περιεχόμενο ή χωρίς πρόοδο → «δεν υποστηρίζεται», όχι μηδενικά', () => {
    const none = display.progressPageView({ kind: 'progress', scope: { kind: 'course', courseId: 'psd999' }, courseId: 'psd999' }, session.studyCourse('psd999', 'psd115'))
    assert.equal(none.kind, 'unsupported')
    const demoCourse = session.studyCourse('demo', 'psd115', DEMO)
    const demo = display.progressPageView({ kind: 'progress', scope: { kind: 'course', courseId: 'demo' }, courseId: 'demo' }, demoCourse)
    assert.equal(demo.kind, 'unsupported')
    // Ασυμφωνία διαδρομής / μαθήματος συνεδρίας → επίσης unsupported (ποτέ πρόοδος άλλου μαθήματος).
    const mismatch = display.progressPageView({ kind: 'progress', scope: { kind: 'course', courseId: 'psd115' }, courseId: 'psd115' }, session.studyCourse('psd200', 'psd115'))
    assert.equal(mismatch.kind, 'unsupported')
  })
})

describe('Φάση 5 I4 — guard για απευθείας imports περιεχομένου PSD115', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
  const files = walk(path.join(root, 'src')).filter((f) => /\.(js|jsx)$/.test(f))
  const rel = (f) => path.relative(root, f).split(path.sep).join('/')
  const importsPsd115Content = (src) => /from\s+['"][^'"]*content\/courses\/psd115\//.test(src)

  // Adapters (η ΜΟΝΗ σύνδεση με το περιεχόμενο) και οι σελίδες του PSD115 (επίπεδο Γ, μένουν ως έχουν).
  const ALLOWED = [
    /^src\/core\/study\/content\.js$/,
    /^src\/core\/routing\/catalog\.js$/,
    /^src\/core\/progress\/adapters\/psd115\.js$/,
    /^src\/pages\/Week[1-4](Layout|Home|TopicPage)\.jsx$/,
    /^src\/pages\/routing\/coursePresentation\.js$/,
    /^src\/components\/[A-Za-z0-9]+Lesson\.jsx$/,
    /^src\/components\/PptSlideDeck\.jsx$/,
  ]
  const MUST_NOT = ['src/hooks/useStudySession.js', 'src/components/Progress.jsx', 'src/components/WrongAnswersReview.jsx', 'src/pages/routing/registryPages.jsx']

  test('μελέτη/εμφάνιση προόδου χωρίς απευθείας import ή σταθερό «psd115»', () => {
    for (const f of MUST_NOT) {
      const src = fs.readFileSync(path.join(root, f), 'utf8')
      assert.equal(importsPsd115Content(src), false, `${f}: import από content/courses/psd115/`)
      assert.equal(/['"]psd115['"]/.test(src), false, `${f}: σταθερό 'psd115'`)
    }
  })

  test('κανένα άλλο αρχείο του src/ δεν εισάγει απευθείας περιεχόμενο PSD115', () => {
    const offenders = files.filter((f) => importsPsd115Content(fs.readFileSync(f, 'utf8'))).map(rel).filter((f) => !ALLOWED.some((re) => re.test(f)))
    assert.deepEqual(offenders, [])
  })

  test('η allowlist δεν περιέχει κανένα από τα αρχεία μελέτης/εμφάνισης', () => {
    for (const f of MUST_NOT) assert.equal(ALLOWED.some((re) => re.test(f)), false, f)
  })
})
