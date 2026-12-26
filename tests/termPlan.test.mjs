/**
 * Κοινό πρόγραμμα ημερών (termPlan.js) με το πραγματικό υλικό και τις πραγματικές ημερομηνίες του εξαμήνου, και το
 * ιστορικό των units από την πρόοδο (unitHistory.js).
 */
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { addDays, daysBetween } from '../src/core/study/studyPlan.js'
import { buildTermPlan, mockMinutes, unitMinutes } from '../src/core/study/termPlan.js'
import { progressBefore, startOfDay, unitDays } from '../src/core/study/unitHistory.js'
import { examCourses, planUnits, unitStates } from '../src/core/study/termCourses.js'
import { daySummary, durationText, joinLabels, taskDone, tasksByCourse } from '../src/components/planDisplay.js'
import { createStoreProgressService } from '../src/core/progress/storeProgressService.js'

const START = '2026-12-25'
const COURSES = examCourses('2026F')
const ALL = COURSES.flatMap(({ courseId, units }) => units.map((unit) => `${courseId}/${unit.id}`))
/** `studied`: unit → μέρες που ανοίχτηκε· η πρώτη είναι η μέρα που διαβάστηκε. */
const input = (studied = {}) => COURSES.map((course) => ({
  ...course,
  units: course.units.map(({ id, minutes }) => {
    const days = studied[`${course.courseId}/${id}`] ?? []
    return { id, minutes, done: days.length > 0, days }
  }),
}))
const plan = (today, studied) => buildTermPlan({ today, courses: input(studied) })
const tasks = (p, type) => p.days.flatMap((day) => day.tasks.filter((task) => task.type === type).map((task) => ({ ...task, date: day.date, key: `${task.courseId}/${task.unitId}` })))
const minutes = (day) => day.tasks.reduce((sum, task) => sum + task.minutes, 0)
const distinct = (list) => new Set(list.map((task) => task.courseId)).size
const examDate = Object.fromEntries(COURSES.map((course) => [course.courseId, course.examDate]))

describe('κοινό πρόγραμμα: κανόνες της ημέρας', () => {
  const p = plan(START)
  test('έξι μαθήματα, 70 units εντός ύλης, κάθε μέρα ως την τελευταία εξέταση', () => {
    assert.deepEqual(COURSES.map((course) => [course.courseId, course.examDate, course.units.length]), [
      ['cybersec', '2027-01-16', 11], ['psd200', '2027-01-20', 11], ['psd110', '2027-01-21', 13],
      ['psd215', '2027-01-25', 9], ['psd125', '2027-01-28', 13], ['psd210', '2027-01-29', 13],
    ])
    assert.deepEqual([p.days[0].date, p.days.at(-1).date, p.days.length], [START, '2027-01-29', 36])
    assert.deepEqual(p.days.filter((day) => day.exams.length).map((day) => `${day.date} ${day.exams}`), COURSES.map((course) => `${course.examDate} ${course.courseId}`))
  })
  test('κάθε unit μία φορά, στη σειρά του μαθήματος και πριν από την εξέτασή του', () => {
    const learn = tasks(p, 'learn')
    assert.deepEqual(learn.map((task) => task.key).sort(), [...ALL].sort())
    for (const { courseId, units } of COURSES) assert.deepEqual(learn.filter((task) => task.courseId === courseId).map((task) => task.unitId), units.map((unit) => unit.id))
    assert.ok(learn.every((task) => daysBetween(task.date, examDate[task.courseId]) > 3))
  })
  test('ως τρία μαθήματα τη μέρα, ως δύο με νέα ύλη, και καμία μέρα πάνω από τέσσερις ώρες', () => {
    for (const day of p.days) {
      assert.ok(distinct(day.tasks) <= 3, day.date)
      assert.ok(distinct(day.tasks.filter((task) => task.type === 'learn')) <= 2, day.date)
      assert.ok(minutes(day) <= 240, `${day.date}: ${minutes(day)}`)
      assert.equal(new Set(day.tasks.map((task) => `${task.type}/${task.courseId}/${task.unitId}`)).size, day.tasks.length, day.date)
    }
    assert.ok(p.dailyMinutes <= 200, `${p.dailyMinutes}`)
  })
  test('η νέα ύλη αρχίζει με τη σειρά που εξετάζονται τα μαθήματα', () => {
    const first = COURSES.map(({ courseId }) => tasks(p, 'learn').find((task) => task.courseId === courseId).date)
    assert.deepEqual(first, [...first].sort())
  })
  test('παραμονή και ημέρα εξέτασης ανήκουν σε αυτήν· με εξέταση την παραμονή, τα λάθη πάνε στην ίδια μέρα', () => {
    assert.deepEqual(tasks(p, 'wrap-up').map((task) => `${task.date} ${task.courseId}`), [
      '2027-01-15 cybersec', '2027-01-19 psd200', '2027-01-21 psd110', '2027-01-24 psd215', '2027-01-27 psd125', '2027-01-29 psd210',
    ])
    for (const day of p.days) {
      const own = day.tasks.find((task) => task.type === 'wrap-up')?.courseId
      if (own || day.exams.length) assert.ok(day.tasks.every((task) => task.courseId === own && ['wrap-up', 'review'].includes(task.type)), day.date)
    }
  })
  test('δύο προσομοιώσεις ανά μάθημα, μία τη μέρα· η πρώτη αφού διαβαστεί όλη η ύλη του', () => {
    const mocks = tasks(p, 'mock')
    assert.equal(new Set(mocks.map((task) => task.date)).size, mocks.length)
    for (const { courseId } of COURSES) {
      const own = mocks.filter((task) => task.courseId === courseId)
      assert.ok(own.length >= 1 && own.length <= 2, courseId)
      assert.ok(own[0].date > tasks(p, 'learn').findLast((task) => task.courseId === courseId).date, courseId)
    }
    assert.ok(mocks.length >= 10, `${mocks.length}`)
  })
  test('κάθε unit επαναλαμβάνεται, ποτέ πριν περάσουν δύο ημέρες από τη μελέτη (ή μία, στην παραμονή)', () => {
    const learned = Object.fromEntries(tasks(p, 'learn').map((task) => [task.key, task.date]))
    const reviews = tasks(p, 'review')
    assert.deepEqual(ALL.filter((key) => !reviews.some((task) => task.key === key)), [])
    assert.ok(reviews.every((task) => daysBetween(learned[task.key], task.date) >= 2 && task.date <= examDate[task.courseId]))
  })
})

describe('κοινό πρόγραμμα: όταν αλλάζουν τα πράγματα', () => {
  /** Μέρα με τη μέρα, από το νέο πρόγραμμα κάθε πρωί. `studies(i)`: αν διάβασε την i-οστή μέρα. */
  const follow = (studies) => {
    const studied = {}
    const budgets = []
    const reviewed = new Set()
    const wrapUps = []
    const mocks = []
    for (let i = 0; i < 36; i += 1) {
      const today = addDays(START, i)
      const p = plan(today, studied)
      budgets.push(p.dailyMinutes)
      if (studies(i)) for (const { type, courseId, unitId } of p.days[0].tasks) {
        if (type === 'wrap-up') wrapUps.push(`${today} ${courseId}`)
        if (type === 'mock') mocks.push({ courseId, date: today })
        if (!unitId) continue
        const key = `${courseId}/${unitId}`
        studied[key] = [...(studied[key] ?? []), today]
        if (type === 'review') reviewed.add(key)
      }
    }
    return { studied, budgets, reviewed, wrapUps, mocks }
  }
  test('αν το ακολουθείς, ο χρόνος της ημέρας δεν φουσκώνει και όλα επαναλαμβάνονται', () => {
    const { studied, budgets, reviewed, wrapUps, mocks } = follow(() => true)
    assert.equal(Object.keys(studied).length, ALL.length)
    assert.ok(Math.max(...budgets) <= budgets[0] + 10, budgets.join(' '))
    // Ό,τι δείχνει το πρόγραμμα από την πρώτη μέρα, γίνεται και στην πράξη.
    // Η νέα ύλη τελειώνει στις 14/1 στο πρόγραμμα και στις 17/1 στην πράξη: οι 15 και 16/1 ανήκουν στην πρώτη εξέταση.
    assert.ok(Object.values(studied).every(([learned]) => learned <= '2027-01-17'))
    assert.deepEqual(wrapUps, tasks(plan(START), 'wrap-up').map((task) => `${task.date} ${task.courseId}`))
    for (const { courseId, examDate: exam } of COURSES) assert.ok(mocks.some((mock) => mock.courseId === courseId && daysBetween(mock.date, exam) <= 7), courseId)
    assert.deepEqual(ALL.filter((key) => !reviewed.has(key)), [])
  })
  test('αν χάνεις κάθε δεύτερη μέρα, η ύλη ξαναμοιράζεται και διαβάζεται όλη', () => {
    assert.equal(Object.keys(follow((i) => i % 2 === 0).studied).length, ALL.length)
  })
  test('αργή αρχή: τίποτα από την ύλη δεν χάνεται, όσο υπάρχει μέρα πριν από την εξέταση', () => {
    for (const today of ['2026-12-28', '2027-01-07', '2027-01-12', '2027-01-15', '2027-01-19', '2027-01-26', '2027-01-27', '2027-01-28']) {
      const expected = COURSES.filter((course) => course.examDate > today).flatMap(({ courseId, units }) => units.map((unit) => `${courseId}/${unit.id}`))
      assert.deepEqual(tasks(plan(today), 'learn').map((task) => task.key).sort(), expected.sort(), today)
    }
    assert.ok(plan('2027-01-07').days.every((day) => distinct(day.tasks) <= 3), 'τα τρία μαθήματα τη μέρα κρατιούνται όσο γίνεται')
  })
  test('την ημέρα της εξέτασης δεν μπαίνει άλλη ύλη της· την επομένη το μάθημα φεύγει', () => {
    const p = plan('2027-01-20')
    assert.deepEqual([p.days[0].exams, p.days[0].tasks], [['psd200'], []])
    assert.ok(!p.days.some((day) => day.tasks.some((task) => ['cybersec', 'psd200'].includes(task.courseId))))
    assert.deepEqual(plan('2027-01-21').days[0].tasks.map((task) => task.type), ['wrap-up'], 'αδιάβαστη ύλη δεν φορτώνεται στην ίδια την ημέρα')
    assert.deepEqual(plan('2027-01-30'), { dailyMinutes: 0, days: [] })
    assert.deepEqual(buildTermPlan({ today: START, courses: [] }), { dailyMinutes: 0, days: [] })
  })
  test('ένα μάθημα μόνο του: ίδιοι κανόνες', () => {
    const [course] = input().slice(1)
    const p = buildTermPlan({ today: START, courses: [course] })
    assert.deepEqual(tasks(p, 'learn').map((task) => task.unitId), course.units.map((unit) => unit.id))
    assert.deepEqual([p.days.at(-1).exams, p.days.at(-2).tasks[0].type], [['psd200'], 'wrap-up'])
  })
  test('επανάληψη: προηγείται ό,τι άνοιξε παλιότερα', () => {
    const studied = Object.fromEntries(COURSES[0].units.map((unit, i) => [`cybersec/${unit.id}`, [addDays('2026-12-25', i)]]))
    const [first] = tasks(plan('2027-01-13', studied), 'review')
    assert.equal(first.key, 'cybersec/u01')
    studied['cybersec/u01'].push('2027-01-10')
    assert.equal(tasks(plan('2027-01-13', studied), 'review')[0].key, 'cybersec/u02')
  })
})

describe('εκτίμηση χρόνου', () => {
  test('από το μέγεθος του υλικού, στρογγυλεμένη στα 5 λεπτά', () => {
    const topics = [{ lesson: { sections: [{ body: 'λέξη '.repeat(1100) }] } }, {}]
    assert.equal(unitMinutes({ topics, cards: 20, questions: 10 }), 25)
    assert.equal(unitMinutes({ topics: [], cards: 0, questions: 0 }), 5)
    assert.equal(mockMinutes({ closed: 30, open: 2 }), 60)
    assert.equal(mockMinutes({ closed: 20, open: 4, minutes: 90 }), 90)
  })
})

describe('ιστορικό units από την πρόοδο', () => {
  const at = (date, hour) => startOfDay(date) + hour * 3_600_000
  const history = {
    events: [
      ...Array.from({ length: 6 }, (_, i) => ({ item: `c/f${i}`, kind: 'flip', t: at('2027-01-02', 9) + i })),
      ...Array.from({ length: 5 }, (_, i) => ({ item: `c/q${i}`, kind: 'answer', t: at('2027-01-05', 23) + i })),
      { item: 'c/q0', kind: 'answer', t: at('2027-01-06', 10) },
    ],
    checklists: { t1: at('2027-01-02', 10), t2: at('2027-01-06', 10) },
  }
  test('η πρόοδος όπως ήταν όταν άρχισε η μέρα', () => {
    const progress = { flashcardSeenIds: ['c/f0'], checklists: { t1: { items: [true] }, t2: { items: [true] } } }
    assert.deepEqual(progressBefore({ history, progress, date: '2027-01-06' }).checklists, { t1: { items: [true] } })
    assert.equal(progressBefore({ history, progress, date: '2027-01-06' }).flashcardSeenIds.length, 6)
    assert.deepEqual(progressBefore({ history, progress, date: '2027-01-02' }), { flashcardSeenIds: [], checklists: {} })
    assert.equal(progressBefore({ history: null, progress, date: '2027-01-02' }), progress, 'χωρίς ιστορικό μετρά η τρέχουσα πρόοδος')
  })
  test('μια μέρα μετρά για τη unit με τουλάχιστον πέντε κάρτες ή ερωτήσεις', () => {
    const unitOf = (item) => (item.startsWith('c/') ? 'u1' : undefined)
    assert.deepEqual(unitDays(history, unitOf), { u1: ['2027-01-02', '2027-01-05'] })
    assert.deepEqual(unitDays(null, unitOf), {})
  })
  test('service.history: ώρες της προόδου, μόνο για ανάγνωση· null χωρίς διαθέσιμη πρόοδο', () => {
    const memory = new Map()
    const storage = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => void memory.set(key, value), removeItem: (key) => void memory.delete(key) }
    const adapters = { psd200: { courseId: 'psd200', hasGroup: () => false, isQuestion: (id) => id === 'q', isCard: (id) => id === 'f', groupOf: () => null, hasTopic: () => true } }
    const service = createStoreProgressService({ adapters, storage, now: () => at('2027-01-02', 9) })
    assert.deepEqual(service.history('psd200'), { events: [], checklists: {} })
    service.forCourse('psd200').markCardSeen('f')
    service.forCourse('psd200').setChecklist('t', [true])
    const saved = service.history('psd200')
    assert.deepEqual(saved.events.map(({ item, kind }) => [item, kind]), [['psd200/f', 'flip']])
    assert.ok(saved.checklists.t > saved.events[0].t - 1)
    assert.equal(service.history('nope'), null)
    assert.equal(createStoreProgressService({ adapters, storage: null }).history('psd200'), null)
  })
})

describe('units του προγράμματος', () => {
  test('κάθε unit έχει τίτλο, διαδρομή, εκτίμηση και τα ids που χρειάζονται για να μετρήσει ως διαβασμένη', () => {
    for (const { courseId } of COURSES) for (const unit of planUnits(courseId)) {
      assert.ok(unit.label && unit.title && unit.path && unit.minutes >= 15 && unit.minutes <= 120, `${courseId}/${unit.id} ${unit.minutes}`)
      assert.ok(unit.cards.length && unit.topics.length && unit.items.length > unit.cards.length, unit.id)
    }
  })
})

describe('η λίστα της ημέρας', () => {
  const course = COURSES[1]
  const [unit] = course.units
  const at = startOfDay('2027-01-02') + 36_000_000
  const events = unit.cards.map((id, i) => ({ item: `psd200/${id}`, kind: 'flip', t: at + i }))
  const checklists = Object.fromEntries(unit.topics.map((topic) => [topic.id, { items: Array(topic.items).fill(true) }]))
  const history = { events, checklists: Object.fromEntries(unit.topics.map((topic) => [topic.id, at])) }
  const progress = { flashcardSeenIds: events.map((event) => event.item), checklists }
  test('ό,τι τελειώνει σήμερα τσεκάρεται, και βγαίνει από το πρόγραμμα από αύριο', () => {
    const [now] = unitStates({ course, progress, history, today: '2027-01-02' })
    assert.deepEqual([now.done, now.doneNow, now.days, now.openedToday], [false, true, [], true])
    const [later] = unitStates({ course, progress, history, today: '2027-01-03' })
    assert.deepEqual([later.done, later.doneNow, later.days, later.openedToday], [true, true, ['2027-01-02'], false])
    const states = unitStates({ course, progress, history, today: '2027-01-02' })
    const done = (type, index = 0) => taskDone({ type, unitId: course.units[index]?.id }, { ...course, states })
    assert.deepEqual([done('learn'), done('review'), done('learn', 1), taskDone({ type: 'mock' }, { ...course, states })], [true, true, false, false])
  })
  test('κείμενα: διάρκεια, μία γραμμή ανά μάθημα', () => {
    assert.deepEqual([40, 60, 80, 105, 170, 190].map(durationText), ['40 λεπτά', '1 ώρα', '1,5 ώρες', '2 ώρες', '3 ώρες', '3 ώρες'])
    assert.equal(joinLabels(['5η Εβδομάδα', '6η Εβδομάδα', '7η Εβδομάδα']), '5η, 6η και 7η Εβδομάδα')
    assert.equal(joinLabels(['Κεφάλαιο Α', '2η Ενότητα']), 'Κεφάλαιο Α και 2η Ενότητα')
    const day = [{ courseId: 'psd200', type: 'mock' }, { courseId: 'psd110', type: 'learn', unitId: 'w01' }, ...['w01', 'w02'].map((unitId) => ({ courseId: 'psd200', type: 'review', unitId }))]
    assert.deepEqual(tasksByCourse(day).map((group) => [group.courseId, group.tasks.length]), [['psd200', 3], ['psd110', 1]])
    assert.equal(daySummary(tasksByCourse(day)[0].tasks, course), 'Προσομοίωση εξέτασης. Επανάληψη: 1η και 2η Εβδομάδα.')
  })
})
