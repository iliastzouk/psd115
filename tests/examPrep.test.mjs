/**
 * Προετοιμασία εξέτασης: πεδίο `exam` του manifest, προσομοίωση (mockExam.js), πρόγραμμα ημερών (studyPlan.js).
 * Τα modules είναι pure και γενικά· `exam` δηλώνουν όλα τα μαθήματα εκτός από το PSD115.
 */
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { psd200 } from '../content/courses/psd200/index.js'
import { psd115 } from '../content/courses/psd115/index.js'
import { COURSES } from '../content/courses/index.js'
import { checkCourseContent } from '../src/core/content/courseContract.js'
import { deriveExams } from '../src/core/content/registry.js'
import { getCourseExam } from '../src/core/routing/catalog.js'
import { courseFinalExam, coursePlanDate, reservedExamDays, termExamCourses } from '../src/core/routing/navigation.js'
import { getFinalExam } from '../src/core/academic/selectors.js'
import { clockNotice, clockText, examFormatText, longDate, mockIntroLines, shortDate, unitMaterialLabel } from '../src/components/examDisplay.js'
import { STUDY_CONTENT } from '../src/core/study/content.js'
import { courseTerms, unitWords } from '../src/core/content/terms.js'
import { buildMockExam, gradeMockExam, mockCounts } from '../src/core/study/mockExam.js'
import { addDays, buildStudyPlan, daysBetween, localDate, unitDone, unitRequirements } from '../src/core/study/studyPlan.js'
import { selectStudyMaterial } from '../src/core/study/scope.js'

/** Ντετερμινιστική γεννήτρια για επαναλήψιμα tests. */
const seeded = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}
const errorsWith = (patch) => checkCourseContent({ ...psd200, exam: { ...psd200.exam, ...patch } }).join('\n')
const inScope = Object.keys(psd200.exam.units).filter((u) => psd200.exam.units[u].scope === 'in')

describe('συμβόλαιο: exam', () => {
  test('είναι προαιρετικό: το PSD115 δεν το δηλώνει και μένει έγκυρο', () => {
    assert.ok(!('exam' in psd115))
    assert.deepEqual(checkCourseContent(psd115), [])
    assert.equal(getCourseExam('psd115'), null)
    assert.equal(getCourseExam('άγνωστο'), null)
  })
  test('η παραγόμενη μορφή είναι ίδια με του manifest', () => {
    assert.deepEqual(Object.keys(deriveExams(COURSES)), ['psd200', 'psd110', 'psd215', 'psd210', 'psd125', 'cybersec'])
    assert.deepEqual(getCourseExam('psd200'), psd200.exam)
  })
  test('απορρίπτει ελλιπή ή άγνωστα δεδομένα', () => {
    assert.match(errorsWith({ openQuestions: 0 }), /exam: το openQuestions/)
    assert.match(errorsWith({ source: '' }), /exam: λείπει ή είναι κενό το «source»/)
    assert.match(errorsWith({ extra: 1 }), /exam: άγνωστο πεδίο «extra»/)
    assert.match(errorsWith({ closedNotes: 'ναι' }), /exam: το closedNotes/)
    assert.match(errorsWith({ formatAnnounced: 'όχι' }), /exam: το formatAnnounced/)
    assert.equal(errorsWith({ formatAnnounced: false }), '')
    assert.match(errorsWith({ guidance: [''] }), /exam: το guidance/)
    const { w04, ...missing } = psd200.exam.units
    assert.ok(w04)
    assert.match(errorsWith({ units: missing }), /exam\.units: λείπει η unit «w04»/)
    assert.match(errorsWith({ units: { ...psd200.exam.units, w99: w04 } }), /exam\.units: άγνωστη unit «w99»/)
    assert.match(errorsWith({ units: { ...psd200.exam.units, w04: { ...w04, scope: 'maybe' } } }), /exam\.units «w04»: άκυρο scope/)
    assert.match(errorsWith({ units: { ...psd200.exam.units, w04: { scope: 'in', reading: 'x' } } }), /exam\.units «w04»: άκυρο material/)
    assert.match(errorsWith({ units: { ...psd200.exam.units, w04: { scope: 'in', material: 'full' } } }), /«w04»: λείπει ή είναι κενό το «reading»/)
  })
  test('earliestDate: προαιρετική πρώτη πιθανή μέρα, όσο η ημερομηνία δεν είναι γνωστή', () => {
    assert.equal(errorsWith({ earliestDate: '2027-01-18' }), '')
    for (const wrong of ['18/1/2027', '2027-02-30', null]) assert.match(errorsWith({ earliestDate: wrong }), /exam: το earliestDate/)
  })
  test('mock: προαιρετικά δικά μας πλήθη και χρόνος, όταν έχουν ανακοινωθεί μόνο τα είδη', () => {
    assert.equal(errorsWith({ mock: { mcq: 20, tf: 0, minutes: 90 } }), '')
    assert.equal(errorsWith({ mock: { mcq: 5, tf: 5 } }), '')
    assert.match(errorsWith({ mock: 20 }), /exam\.mock: αναμενόταν αντικείμενο/)
    assert.match(errorsWith({ mock: { mcq: 0, tf: 0 } }), /exam\.mock: το mcq/)
    assert.match(errorsWith({ mock: { mcq: 1, tf: -1 } }), /exam\.mock: το tf/)
    assert.match(errorsWith({ mock: { mcq: 1, tf: 0, minutes: 0 } }), /exam\.mock: το minutes/)
    assert.match(errorsWith({ mock: { mcq: 1, tf: 0, seconds: 5 } }), /exam\.mock: άγνωστο πεδίο «seconds»/)
  })
  test('σελίδες επανάληψης: προαιρετικές, αλλά υπαρκτά topics της ίδιας unit', () => {
    const { units } = psd200.exam
    assert.ok(inScope.every((u) => units[u].reviewTopic === `week-${Number(u.slice(1))}-review`))
    assert.equal(psd200.exam.finalReview, 'total-review')
    const { reviewTopic, ...without } = units.w04
    assert.ok(reviewTopic)
    assert.equal(errorsWith({ units: { ...units, w04: without } }), '')
    assert.match(errorsWith({ units: { ...units, w04: { ...units.w04, reviewTopic: 'week-5-review' } } }), /«w04»: το reviewTopic «week-5-review» δεν είναι topic της unit/)
    assert.match(errorsWith({ finalReview: 'nope' }), /exam: άγνωστο topic στο finalReview «nope»/)
  })
  test('εντός ύλης χωρίς υλικό μελέτης → σφάλμα', () => {
    const units = { ...psd200.exam.units, w03: { scope: 'in', material: 'partial', reading: 'x' } }
    assert.match(errorsWith({ units }), /exam\.units «w03»: εντός ύλης χωρίς κατηγορίες/)
  })
})

describe('προσομοίωση εξέτασης', () => {
  const study = STUDY_CONTENT.psd200
  const build = (seed = 1, counts) => buildMockExam({ study, exam: psd200.exam, random: seeded(seed), counts })
  // Η συνολική επανάληψη ανήκει στη 12η εβδομάδα.
  const unitOf = (id) => (id.startsWith('total-rev-') ? 'w12' : id.slice(0, 3))

  test('τρία μέρη στη μορφή της ανακοίνωσης: πολλαπλής, Σ/Λ, δύο ανοιχτές', () => {
    const paper = build()
    assert.equal(paper.mcq.length, 20)
    assert.equal(paper.tf.length, 10)
    assert.equal(paper.open.length, 2)
    assert.ok(paper.mcq.every((q) => q.type === 'mcq') && paper.tf.every((q) => q.type === 'tf'))
  })
  test('τα πλήθη του μαθήματος (`mock`) υπερισχύουν των προεπιλογών', () => {
    assert.deepEqual(mockCounts(psd200.exam), { mcq: 20, tf: 10 })
    const exam = { ...psd200.exam, openQuestions: 4, mock: { mcq: 12, tf: 0, minutes: 90 } }
    const paper = buildMockExam({ study, exam, random: seeded(5) })
    assert.deepEqual([paper.mcq.length, paper.tf.length, paper.open.length], [12, 0, 4])
  })
  test('μόνο από εβδομάδες εντός ύλης, χωρίς διπλές ερωτήσεις', () => {
    for (let seed = 1; seed <= 25; seed += 1) {
      const paper = build(seed)
      const ids = [...paper.mcq, ...paper.tf, ...paper.open].map((q) => q.id)
      assert.equal(new Set(ids).size, ids.length)
      assert.ok(ids.every((id) => inScope.includes(unitOf(id))), ids.join())
      assert.ok([...paper.mcq, ...paper.tf, ...paper.open].every((q) => q.unitId === unitOf(q.id)))
    }
  })
  test('ισοκατανομή: κάθε εβδομάδα εντός ύλης εκπροσωπείται και οι ανοιχτές έρχονται από διαφορετικές', () => {
    for (let seed = 1; seed <= 25; seed += 1) {
      const paper = build(seed)
      assert.deepEqual([...new Set(paper.mcq.map((q) => q.unitId))].sort(), inScope)
      assert.notEqual(paper.open[0].unitId, paper.open[1].unitId)
    }
  })
  test('ανακατεύει τις επιλογές κρατώντας τη σωστή', () => {
    const original = new Map(study.quizQuestions.map((q) => [q.id, q]))
    for (const q of build(7).mcq) {
      const source = original.get(q.id)
      assert.equal(q.options[q.correctIndex], source.options[source.correctIndex])
      assert.deepEqual([...q.options].sort(), [...source.options].sort())
    }
  })
  test('λιγότερο διαθέσιμο υλικό → όσες υπάρχουν, χωρίς επανάληψη', () => {
    const paper = build(1, { mcq: 10000, tf: 10000 })
    const available = study.quizQuestions.filter((q) => inScope.includes(unitOf(q.id)))
    assert.equal(paper.mcq.length + paper.tf.length, available.length)
  })
  test('βαθμολόγηση: σωστές, λάθος, αναπάντητες και ανάλυση ανά εβδομάδα', () => {
    const paper = build(3)
    const closed = [...paper.mcq, ...paper.tf]
    const answers = Object.fromEntries(closed.map((q, i) => [q.id, q.correctIndex === 0 && i === 0 ? 1 : i === 0 ? 0 : q.correctIndex]))
    delete answers[closed[1].id]
    const result = gradeMockExam(paper, answers)
    assert.deepEqual([result.total, result.correct, result.wrong, result.blank], [30, 28, 1, 1])
    assert.equal(result.byUnit.reduce((sum, u) => sum + u.total, 0), 30)
    assert.equal(result.byUnit.reduce((sum, u) => sum + u.correct, 0), 28)
    assert.ok(result.byUnit.every((u, i, list) => i === 0 || list[i - 1].correct / list[i - 1].total <= u.correct / u.total), 'πρώτα οι πιο αδύναμες')
  })
})

describe('πρόγραμμα ημερών', () => {
  const units = (done = []) => inScope.map((id) => ({ id, done: done.includes(id) }))
  const plan = (today, done) => buildStudyPlan({ today, examDate: '2027-01-20', units: units(done) })
  const tasks = (p, type) => p.days.flatMap((d) => d.tasks.filter((t) => t.type === type).map((t) => ({ ...t, date: d.date, daysLeft: d.daysLeft })))

  test('ημερομηνίες χωρίς ζώνη ώρας', () => {
    assert.equal(daysBetween('2026-12-23', '2027-01-20'), 28)
    assert.equal(addDays('2026-12-31', 1), '2027-01-01')
    assert.equal(localDate(new Date(2026, 11, 3, 23, 59)), '2026-12-03')
  })
  test('από 23/12: κάθε εβδομάδα της ύλης μία φορά, στη σειρά, και καμία νέα στο τέλος', () => {
    const p = plan('2026-12-23')
    assert.equal(p.status, 'plan')
    assert.equal(p.daysLeft, 28)
    assert.equal(p.days.length, 28)
    assert.deepEqual([p.days[0].date, p.days.at(-1).date], ['2026-12-23', '2027-01-19'])
    assert.deepEqual(tasks(p, 'learn').map((t) => t.unitId), inScope)
    assert.equal(tasks(p, 'learn')[0].date, '2026-12-23')
    assert.ok(tasks(p, 'learn').at(-1).daysLeft > 8)
  })
  test('καμία μέρα κενή· τουλάχιστον δύο επαναλήψεις ανά εβδομάδα, ποτέ πριν μελετηθεί', () => {
    const p = plan('2026-12-23')
    assert.ok(p.days.every((d) => d.tasks.length > 0), p.days.filter((d) => !d.tasks.length).map((d) => d.date).join())
    const learned = new Map(tasks(p, 'learn').map((t) => [t.unitId, t.date]))
    const reviews = tasks(p, 'review')
    for (const id of inScope) assert.ok(reviews.filter((t) => t.unitId === id).length >= 2, id)
    assert.ok(reviews.every((t) => daysBetween(learned.get(t.unitId), t.date) >= 2))
  })
  test('προσομοιώσεις μόνο στην τελική ευθεία· την παραμονή μόνο τα λάθη', () => {
    const p = plan('2026-12-23')
    assert.deepEqual(tasks(p, 'mock').map((t) => t.daysLeft), [7, 4, 2])
    assert.deepEqual(p.days.at(-1).tasks, [{ type: 'wrap-up' }])
  })
  test('χαμένες μέρες: ό,τι λείπει ξαναμοιράζεται, οι διαβασμένες εβδομάδες δεν ξαναμπαίνουν', () => {
    const p = plan('2027-01-08', ['w01', 'w02'])
    assert.deepEqual(tasks(p, 'learn').map((t) => t.unitId), inScope.slice(2))
    assert.ok(tasks(p, 'review').some((t) => t.unitId === 'w01'))
  })
  test('όλα διαβασμένα: μόνο επαναλήψεις και προσομοιώσεις, με εναλλαγή από μέρα σε μέρα', () => {
    const a = plan('2027-01-05', inScope)
    const b = plan('2027-01-06', inScope)
    assert.equal(tasks(a, 'learn').length, 0)
    assert.ok(a.days.every((d) => d.tasks.length > 0))
    assert.notDeepEqual(a.days[0].tasks, b.days[0].tasks)
  })
  test('λίγες μέρες: όλη η ύλη χωράει, ακόμα και την παραμονή', () => {
    for (const today of ['2027-01-15', '2027-01-18', '2027-01-19']) {
      const p = plan(today)
      assert.deepEqual(tasks(p, 'learn').map((t) => t.unitId), inScope, today)
      assert.ok(p.days.at(-1).tasks.some((t) => t.type === 'wrap-up'), today)
    }
    assert.deepEqual(tasks(plan('2027-01-15'), 'mock').map((t) => t.daysLeft), [2])
  })
  test('δεσμευμένες μέρες άλλης εξέτασης: κενές από ύλη, και το πρόγραμμα τελειώνει πριν από αυτές', () => {
    const reserved = [{ date: '2027-01-19', courseId: 'psd200' }, { date: '2027-01-20', courseId: 'psd200' }]
    const p = buildStudyPlan({ today: '2026-12-24', examDate: '2027-01-21', units: units(), reserved })
    assert.deepEqual([p.daysLeft, p.days.length, p.days[0].daysLeft], [28, 28, 28])
    assert.deepEqual(p.days.slice(-2).map((d) => [d.date, d.tasks]), reserved.map(({ date }) => [date, [{ type: 'other-exam', courseId: 'psd200' }]]))
    assert.deepEqual(p.days.at(-3).tasks, [{ type: 'wrap-up' }])
    assert.deepEqual(tasks(p, 'learn').map((t) => t.unitId), inScope)
    const own = tasks(p, 'mock').map((t) => t.date)
    assert.deepEqual(own, ['2027-01-12', '2027-01-15', '2027-01-17'])
    assert.ok(tasks(plan('2026-12-24'), 'mock').every((t) => !own.includes(t.date)), 'δύο προσομοιώσεις δεν πέφτουν την ίδια μέρα')
  })
  test('μόνο δεσμευμένες μέρες: η ύλη δεν χάνεται', () => {
    const reserved = [{ date: '2027-01-19', courseId: 'x' }]
    const p = buildStudyPlan({ today: '2027-01-19', examDate: '2027-01-20', units: units(), reserved })
    assert.deepEqual(tasks(p, 'learn').map((t) => t.unitId), inScope)
  })
  test('ημέρα εξέτασης, μετά, ή άγνωστη ημερομηνία: κανένα πρόγραμμα', () => {
    assert.deepEqual(plan('2027-01-20'), { status: 'exam-day', daysLeft: 0, days: [] })
    assert.deepEqual(plan('2027-01-21'), { status: 'past', daysLeft: -1, days: [] })
    assert.deepEqual(buildStudyPlan({ today: '2026-12-23', examDate: null, units: units() }), { status: 'no-date', daysLeft: null, days: [] })
  })
  test('οι σελίδες επανάληψης δεν ζητούνται για να μετρήσει μια εβδομάδα ως διαβασμένη', () => {
    const requirements = (unitId, exam = psd200.exam) => unitRequirements({ exam, unitId, cards: selectStudyMaterial({ kind: 'unit', courseId: 'psd200', unitId }).flashcards, topics: psd200.topics })
    assert.deepEqual([requirements('w01').cards.length, requirements('w01').topics.length], [42, 9])
    for (const unitId of inScope) {
      const { cards, topics } = requirements(unitId)
      assert.ok(cards.length && topics.length, unitId)
      assert.ok(![...cards, ...topics.map((topic) => topic.id)].some((id) => /-rev-|review/.test(id)), unitId)
    }
    // Χωρίς δηλωμένες σελίδες επανάληψης μετρούν όλα (όπως στο PSD110).
    const plain = { units: { w12: { scope: 'in' } } }
    assert.equal(requirements('w12', plain).topics.length, 7)
  })
  test('διαβασμένη εβδομάδα = όλες οι κάρτες και όλη η λίστα ελέγχου των θεμάτων της', () => {
    const cards = ['a', 'b']
    const courseId = 'c'
    const all = ['c/a', 'c/b']
    const topics = [{ id: 't1', items: 2 }, { id: 't2', items: 0 }]
    const progress = (seen, items) => ({ flashcardSeenIds: seen, checklists: items ? { t1: { items } } : {} })
    assert.equal(unitDone({ courseId, cards, topics, progress: progress(all, [true, true]) }), true)
    assert.equal(unitDone({ courseId, cards, topics, progress: progress(['c/a'], [true, true]) }), false)
    assert.equal(unitDone({ courseId, cards, topics, progress: progress(all, [true, false]) }), false)
    assert.equal(unitDone({ courseId, cards, topics, progress: progress(all, null) }), false)
    assert.equal(unitDone({ courseId, cards: [], topics: [], progress: progress([], null) }), false)
  })
})

describe('ημερομηνία και κείμενα εξέτασης', () => {
  test('από το academic registry· null όταν δεν είναι γνωστή', () => {
    assert.deepEqual(courseFinalExam('psd200'), { date: '2027-01-20', time: '18:00-20:30' })
    assert.equal(courseFinalExam('psd125'), null)
    assert.equal(courseFinalExam('nope'), null)
    assert.deepEqual(['psd200', 'psd125', 'nope'].map(coursePlanDate), ['2027-01-20', '2027-01-18', null])
  })
  test('προτεραιότητα έχει ό,τι εξετάζεται νωρίτερα: παραμονή και ημέρα εξέτασης', () => {
    const cyber = [{ date: '2027-01-15', courseId: 'cybersec' }, { date: '2027-01-16', courseId: 'cybersec' }]
    assert.deepEqual(reservedExamDays('cybersec'), [])
    assert.deepEqual(reservedExamDays('psd200'), cyber)
    assert.deepEqual(reservedExamDays('psd110'), [...cyber, { date: '2027-01-19', courseId: 'psd200' }, { date: '2027-01-20', courseId: 'psd200' }])
    assert.deepEqual(reservedExamDays('psd215').map((d) => `${d.date} ${d.courseId}`), ['2027-01-15 cybersec', '2027-01-16 cybersec', '2027-01-19 psd200', '2027-01-20 psd200', '2027-01-21 psd110'])
    assert.deepEqual(reservedExamDays('psd125'), cyber, 'άγνωστη ημερομηνία: μετρά η πρώτη πιθανή μέρα')
    assert.deepEqual(reservedExamDays('nope'), [])
  })
  test('τα μαθήματα με πρόγραμμα ενός εξαμήνου, με τη σειρά που εξετάζονται, τελευταίο όποιο δεν έχει ημερομηνία', () => {
    assert.deepEqual(termExamCourses('2026F').map((c) => c.courseId), ['cybersec', 'psd200', 'psd110', 'psd215', 'psd210', 'psd125'])
    assert.deepEqual(termExamCourses('2026S'), [])
  })
  test('με δύο εγγραφές μετρά η πιο πρόσφατη', () => {
    const final = (date) => [{ kind: 'final', date, time: 'unknown', scope: 'unknown' }]
    const reg = {
      terms: [{ id: 'a' }, { id: 'b' }],
      enrollments: [{ courseId: 'x', termId: 'b', exams: final('2027-02-02') }, { courseId: 'x', termId: 'a', exams: final('2026-02-02') }],
    }
    assert.deepEqual(getFinalExam(reg, 'x'), { date: '2027-02-02', time: null })
  })
  test('κείμενα μορφής: λέμε μόνο όσα έχουν ανακοινωθεί', () => {
    const known = { closedNotes: true, openQuestions: 4, mock: { mcq: 20, tf: 0, minutes: 90 } }
    assert.equal(examFormatText(psd200.exam), 'Πολλαπλής επιλογής, Σωστό/Λάθος και 2 ανοιχτές ερωτήσεις, με κλειστές σημειώσεις.')
    assert.equal(examFormatText(known), 'Πολλαπλής επιλογής και ανοιχτές ερωτήσεις, σε 90 λεπτά, με κλειστές σημειώσεις.')
    assert.equal(examFormatText({ closedNotes: true, openQuestions: 3, formatAnnounced: false }), 'Η μορφή δεν έχει ανακοινωθεί. Κλειστές σημειώσεις.')
    assert.equal(mockIntroLines(psd200.exam).length, 2)
    const lines = mockIntroLines(known)
    assert.match(lines[0], /^20 πολλαπλής επιλογής και 4 ανοιχτές ερωτήσεις,/)
    assert.match(lines[1], /όχι τα πλήθη τους/)
    assert.match(lines[2], /90 λεπτά/)
  })
  test('ρολόι προσομοίωσης: ειδοποιήσεις στα 10 λεπτά, στο 1 λεπτό και στη λήξη', () => {
    assert.deepEqual([90 * 60_000, 61_000, 59_400, 0, -5000].map(clockText), ['90:00', '1:01', '1:00', '0:00', '0:00'])
    assert.equal(clockNotice(600_001), '')
    assert.match(clockNotice(600_000), /10 λεπτά/)
    assert.match(clockNotice(60_000), /1 λεπτό/)
    assert.match(clockNotice(0), /τελείωσε/)
  })
  test('οι units λέγονται όπως ορίζει το μάθημα', () => {
    assert.deepEqual(unitWords(courseTerms(psd200)), { one: 'εβδομάδα', many: 'εβδομάδες', of: 'εβδομάδας' })
    assert.deepEqual(unitWords(), { one: 'ενότητα', many: 'ενότητες', of: 'ενότητας' })
  })
  test('ετικέτες υλικού και ημερομηνίες στα ελληνικά', () => {
    assert.equal(unitMaterialLabel(undefined), 'Διαθέσιμο')
    assert.equal(unitMaterialLabel(psd200.exam.units.w01), 'Πλήρες υλικό')
    assert.equal(unitMaterialLabel({ scope: 'in', material: 'partial', reading: 'x' }), 'Βασικά σημεία, χωρίς διαφάνειες')
    assert.equal(unitMaterialLabel(psd200.exam.units.w13), 'Εκτός ύλης εξέτασης')
    assert.equal(longDate('2027-01-20'), 'Τετάρτη 20 Ιανουαρίου')
    assert.match(shortDate('2027-01-20'), /^Τετ 20 Ιαν/)
  })
})
