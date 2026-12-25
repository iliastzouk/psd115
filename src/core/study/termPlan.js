/**
 * Κοινό πρόγραμμα ημερών για όλα τα μαθήματα ενός εξαμήνου που εξετάζονται (pure). Υπολογίζεται κάθε φορά από τη σημερινή
 * ημερομηνία και τις units που έχουν ήδη διαβαστεί: ό,τι χαθεί ξαναμοιράζεται. Τίποτα δεν αποθηκεύεται.
 *
 *  1. Χρόνος, όχι πλήθος: κάθε unit έχει εκτίμηση λεπτών. Η μέρα έχει τρεις ώρες, και περισσότερες μόνο αν αλλιώς η νέα
 *     ύλη κάποιου μαθήματος δεν τελειώνει πριν από την τελευταία του προσομοίωση.
 *  2. Νέα ύλη: δύο μαθήματα τη μέρα, με τη σειρά που εξετάζονται. Όταν μια εξέταση απέχει 3 ημέρες ή λιγότερες, το πολύ
 *     μία νέα unit: η μέρα ανήκει στην επανάληψη.
 *  3. Επανάληψη: διαβασμένες units, με διάστημα τουλάχιστον 2 ημερών. Προηγείται μάθημα που εξετάζεται σε 6 ημέρες ή
 *     λιγότερες, και ανάμεσα σε αυτά όποιο έχει επαναληφθεί λιγότερο· μέσα στο μάθημα, ό,τι άνοιξε παλιότερα.
 *  4. Προσομοιώσεις: μία την τελευταία ελεύθερη μέρα πριν από την εξέταση και μία νωρίτερα, αν η ύλη έχει διαβαστεί. Μία τη μέρα.
 *  5. Παραμονή και ημέρα εξέτασης ανήκουν σε αυτήν: μόνο τα λάθη, και όσες units δεν έχουν επαναληφθεί ποτέ. Αν η παραμονή
 *     είναι η εξέταση άλλου μαθήματος, αυτά γίνονται την ίδια μέρα.
 *
 * Ημερομηνίες: κείμενο YYYY-MM-DD, χωρίς ώρα και ζώνη ώρας.
 */
import { addDays, daysBetween } from './studyPlan.js'

export const MAX_COURSES_A_DAY = 3
/**
 * Όρια νέας ύλης ανά ημέρα, από τα συνηθισμένα προς τα χαλαρότερα: τα επόμενα δοκιμάζονται μόνο όταν δεν βγαίνει με τα
 * προηγούμενα (`most` = ως πόσα λεπτά τη μέρα), ώστε να μη χαθεί ποτέ ύλη. closeUnits = όταν πλησιάζει εξέταση.
 */
const LIMITS = [
  { courses: 2, units: 4, closeUnits: 1, most: 240 },
  { courses: 2, units: Infinity, closeUnits: 2, most: 360 },
  { courses: 2, units: Infinity, closeUnits: Infinity, most: 720 },
  { courses: Infinity, units: Infinity, closeUnits: Infinity, most: 100_000 },
]
const MAX_REVIEWS = 7
const MAX_REVIEWS_WITH_LEARN = 2
const MAX_REVIEWS_ON_EVE = 4
const MIN_GAP = 2
const URGENT_DAYS = 6
const CLOSE_DAYS = 3
const EARLY_MOCK_GAP = 3
const WRAP_UP_MINUTES = 40
/** Μια συνηθισμένη μέρα. Σταθερή βάση, ώστε η νέα ύλη να τελειώνει νωρίς και να μην απλώνεται ως τις παραμονές. */
const DAY_MINUTES = 180
/** Μια μέρα μπορεί να ξεπεράσει τον συνηθισμένο χρόνο το πολύ τόσο, για να μη σπάσει μια unit στα δύο. */
const OVERFLOW = 30
/** Πάνω από τόσα λεπτά τη μέρα το πρόγραμμα λέει ότι δύσκολα βγαίνει. */
export const HEAVY_DAY_MINUTES = 300

const round5 = (minutes) => Math.max(5, Math.round(minutes / 5) * 5)
const wordCount = (text) => String(text ?? '').split(/\s+/).filter(Boolean).length
const total = (tasks) => tasks.reduce((sum, task) => sum + task.minutes, 0)

/**
 * Εκτίμηση χρόνου μιας unit από το μέγεθος του υλικού της στην εφαρμογή: προσεκτική ανάγνωση 110 λέξεις το λεπτό, κάρτα
 * 20 δευτερόλεπτα, ερώτηση 36. Δεν μετρά το βιβλίο ούτε τις ερωτήσεις ανάπτυξης.
 */
export const unitMinutes = ({ topics, cards, questions }) =>
  round5(topics.flatMap((topic) => topic.lesson?.sections ?? []).reduce((sum, section) => sum + wordCount(section.body), 0) / 110 + cards * 0.35 + questions * 0.6)

/** Προσομοίωση: ο χρόνος που δίνει η εξέταση ή, όσο δεν είναι γνωστός, 1 λεπτό ανά κλειστή και 15 ανά ανοιχτή ερώτηση. */
export const mockMinutes = ({ closed, open, minutes }) => minutes ?? round5(closed + open * 15)

const reviewMinutes = (unit) => Math.min(25, Math.max(10, round5(unit.minutes * 0.3)))

function review(entry, tasks, day) {
  tasks.push({ courseId: entry.course.courseId, type: 'review', unitId: entry.unit.id, minutes: reviewMinutes(entry.unit) })
  Object.assign(entry, { last: day, times: entry.times + 1 })
}

/** Το ημερολόγιο χωρίς υλικό: εξετάσεις, δεσμευμένες μέρες, προσομοιώσεις και προθεσμία νέας ύλης ανά μάθημα. */
function layout(today, courses, examDays) {
  const calendar = Array.from({ length: daysBetween(today, courses.at(-1).examDate) + 1 }, (_, i) => addDays(today, i))
  const wrapUps = new Map()
  for (const course of courses) {
    const eve = addDays(course.examDate, -1)
    const date = examDays.has(eve) ? course.examDate : eve
    if (date >= today) wrapUps.set(date, [...(wrapUps.get(date) ?? []), course.courseId])
  }
  const free = calendar.filter((date) => !examDays.has(date) && !wrapUps.has(date))
  const mocks = new Map()
  const lastMock = new Map()
  const place = (course, limit) => {
    const date = free.findLast((day) => day < course.examDate && day <= limit && !mocks.has(day))
    if (date) mocks.set(date, course.courseId)
    return date
  }
  // Με μία μόνο ελεύθερη μέρα προηγείται η ύλη, αν μένει.
  const enough = (course) => free.filter((day) => day < course.examDate).length > 1 || course.units.every((unit) => unit.done)
  for (const course of courses) if (enough(course)) lastMock.set(course.courseId, place(course, course.examDate))
  const early = new Set()
  for (const course of courses) {
    const last = lastMock.get(course.courseId)
    const date = last && place(course, addDays(last, -EARLY_MOCK_GAP))
    if (date) early.add(date)
  }
  const deadline = new Map(courses.map((course) => {
    const own = free.filter((day) => day < course.examDate)
    return [course.courseId, own.findLast((day) => day < (lastMock.get(course.courseId) ?? course.examDate)) ?? own.at(-1) ?? null]
  }))
  return { calendar, wrapUps, free: new Set(free), mocks, early, deadline }
}

/** Μοιράζει το υλικό με σταθερό χρόνο ανά ημέρα· null αν κάποιο μάθημα δεν προλαβαίνει την προθεσμία του. */
function fill({ today, courses, plan, budget, limits }) {
  const pending = new Map(courses.map((course) => [course.courseId, course.units.filter((unit) => !unit.done)]))
  // Η πρώτη μέρα μιας διαβασμένης unit είναι η μελέτη, οι επόμενες επαναλήψεις.
  const known = courses.flatMap((course) => course.units.filter((unit) => unit.done).map((unit) => ({
    course,
    unit,
    last: unit.days?.length ? -daysBetween(unit.days.at(-1), today) : -Infinity,
    times: Math.max(0, (unit.days?.length ?? 0) - 1),
  })))
  let bank = 0

  const days = plan.calendar.map((date, day) => {
    const exams = courses.filter((course) => course.examDate === date).map((course) => course.courseId)
    const tasks = (plan.wrapUps.get(date) ?? []).map((courseId) => ({ courseId, type: 'wrap-up', minutes: WRAP_UP_MINUTES }))
    const learn = (course) => {
      const unit = pending.get(course.courseId).shift()
      tasks.push({ courseId: course.courseId, type: 'learn', unitId: unit.id, minutes: unit.minutes })
      known.push({ course, unit, last: day, times: 0 })
      return unit.minutes
    }
    // Χωρίς ελεύθερη μέρα πριν από την εξέταση: ό,τι μένει μπαίνει στην παραμονή αντί να χαθεί.
    for (const course of courses) if (plan.wrapUps.get(date)?.includes(course.courseId) && !plan.deadline.get(course.courseId)) while (pending.get(course.courseId).length) learn(course)
    if (!plan.free.has(date)) {
      const missed = known.filter((entry) => plan.wrapUps.get(date)?.includes(entry.course.courseId) && !entry.times && entry.last < day)
      for (const entry of missed.slice(0, MAX_REVIEWS_ON_EVE)) review(entry, tasks, day)
      return { date, exams, tasks }
    }

    const mockCourse = courses.find((course) => course.courseId === plan.mocks.get(date))
    if (mockCourse && !(plan.early.has(date) && pending.get(mockCourse.courseId).length)) tasks.push({ courseId: mockCourse.courseId, type: 'mock', minutes: mockCourse.mockMinutes })

    const daysTo = (course) => daysBetween(date, course.examDate)
    const urgent = (entry) => daysTo(entry.course) <= URGENT_DAYS
    // Πόσες φορές έχει ξαναπεράσει κατά μέσο όρο η ύλη ενός μαθήματος.
    const share = ({ course }) => known.reduce((sum, entry) => sum + (entry.course === course ? entry.times : 0), 0) / course.units.length
    const nextReviews = () => known
      .filter((entry) => daysTo(entry.course) > 0 && day - entry.last >= MIN_GAP)
      .map((entry) => ({ entry, rank: [urgent(entry) ? 0 : 1, share(entry), daysTo(entry.course), entry.times, entry.last] }))
      .sort((a, b) => a.rank.reduce((order, value, i) => order || value - b.rank[i], 0))
      .map(({ entry }) => entry)
    const [reserve] = nextReviews()
    bank += budget - total(tasks) - (reserve ? reviewMinutes(reserve.unit) : 0)
    const chosen = courses.filter((course) => pending.get(course.courseId).length && plan.deadline.get(course.courseId) >= date).slice(0, limits.courses)
    const close = courses.some((course) => daysTo(course) > 0 && daysTo(course) <= CLOSE_DAYS)
    const maxUnits = close ? Math.min(limits.units, limits.closeUnits) : limits.units
    const learned = new Map(chosen.map((course) => [course, 0]))
    for (let count = 0; count < maxUnits; count += 1) {
      const next = chosen
        .filter((course) => pending.get(course.courseId).length)
        .sort((a, b) => learned.get(a) - learned.get(b))
        .find((course) => {
          const { minutes } = pending.get(course.courseId)[0]
          return bank >= minutes / 2 && (!count || total(tasks) + minutes <= budget + OVERFLOW)
        })
      if (!next) break
      const minutes = learn(next)
      learned.set(next, learned.get(next) + minutes)
      bank -= minutes
    }
    if (![...pending.values()].some((units) => units.length)) bank = 0

    const [maxReviews, target] = tasks.some((task) => task.type === 'learn') ? [MAX_REVIEWS_WITH_LEARN, budget] : [MAX_REVIEWS, DAY_MINUTES]
    for (let count = 0; count < maxReviews; count += 1) {
      const entry = nextReviews().find(({ course, unit }) => new Set([...tasks.map((task) => task.courseId), course.courseId]).size <= MAX_COURSES_A_DAY
        && (!count || total(tasks) + reviewMinutes(unit) <= target))
      if (!entry) break
      review(entry, tasks, day)
    }
    return { date, exams, tasks }
  })
  return courses.some((course) => pending.get(course.courseId).length) ? null : days
}

/**
 * @param {{ today: string, courses: { courseId: string, examDate: string, mockMinutes: number,
 *   units: { id: string, done: boolean, minutes: number, days?: string[] }[] }[] }} input  units εντός ύλης, στη σειρά·
 *   done, days (μέρες που ανοίχτηκε) = πριν από σήμερα
 * @returns {{ dailyMinutes: number, days: { date: string, exams: string[],
 *   tasks: { courseId: string, type: 'learn' | 'review' | 'mock' | 'wrap-up', unitId?: string, minutes: number }[] }[] }}
 *   dailyMinutes = ο χρόνος που χρειάζεται μια συνηθισμένη μέρα· κενό πρόγραμμα όταν έχουν γίνει όλες οι εξετάσεις
 */
export function buildTermPlan({ today, courses }) {
  const active = courses.filter((course) => course.examDate >= today).sort((a, b) => a.examDate.localeCompare(b.examDate))
  if (!active.length) return { dailyMinutes: 0, days: [] }
  const plan = layout(today, active, new Set(courses.map((course) => course.examDate)))
  // Εξέταση σήμερα: ό,τι δεν διαβάστηκε δεν μπαίνει πια σε πρόγραμμα.
  const planned = active.map((course) => (course.examDate > today ? course : { ...course, units: course.units.filter((unit) => unit.done) }))
  for (const { most, ...limits } of LIMITS) {
    for (let budget = DAY_MINUTES; budget <= most; budget = Math.ceil((budget * (budget < 300 ? 1 : 1.1)) / 10 + 0.1) * 10) {
      const days = fill({ today, courses: planned, plan, budget, limits })
      if (days) return { dailyMinutes: budget, days }
    }
  }
  throw new Error('buildTermPlan: το υλικό δεν χωρά σε καμία μέρα')
}
