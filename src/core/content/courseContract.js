/**
 * Συμβόλαιο περιεχομένου μαθήματος (Φάση 6d): ένα manifest ανά μάθημα, pure έλεγχος, κανένα μάθημα στον κώδικα.
 *
 *   {
 *     id:         courseId (ίδιο με το academic registry)
 *     terms?:     { unit, units, unitShort }  ορολογία του μαθήματος (προεπιλογή: «Ενότητα», Δ5)
 *     units:      [{ id, order, label, title, kind, legacy?: { route } }]
 *     topics:     [{ id, unit, legacySlug?, title?, lesson? }]  προαιρετικό περιεχόμενο topic
 *     study:      { categories, unitCategories: { [unitId]: category[] }, flashcards, quizQuestions,
 *                   getCategoryLabel, examQuestions: { [unitId]: () => examQuestion[] } }
 *     lesson?:    { intro, sections, focusAreas, keywords, sourceNote, sourcePage, categoryId,
 *                   flashcards, lessonQuizIds, progressChecklist, traps, memoryHackLines,
 *                   examQuestions, pptRange, sourceLinks, accent }
 *     docs:       [{ id, unit, kind, path, provenance }]  path σχετικό με το public/
 *     exam?:      { source, closedNotes, openQuestions, formatAnnounced?: boolean, earliestDate?: 'YYYY-MM-DD', guidance: string[], finalReview?: topicId,
 *                   units: { [unitId]: { scope: 'in', material: 'full' | 'partial', reading, reviewTopic?: topicId } | { scope: 'out' } } }
 *                 εξεταστέα ύλη και μορφή της τελικής εξέτασης· η ημερομηνία μένει στο academic registry.
 *                 formatAnnounced: false = η μορφή δεν έχει ανακοινωθεί· η προσομοίωση είναι δική μας επιλογή
 *                 reviewTopic / finalReview = σελίδα επανάληψης της unit / όλης της ύλης: δίνεται τις μέρες επανάληψης /
 *                 προσομοίωσης και δεν μετρά στο «διαβασμένη εβδομάδα»
 *     slides?:    { decks: { [unitId]: deckId }, byTopic: { [topicId]: number[] }, topicDecks?: { [topicId]: deckId } }
 *                 topicDecks: θέμα που δείχνει άλλο αρχείο από το deck της unit του
 *     provenance: { origin: 'original', license: 'own', author }
 *               | { origin: 'licensed', source, license | permission, attribution }
 *               | { origin: 'legacy', reviewed: boolean }
 *   }
 *
 * Τα legacy πεδία (legacy.route, legacySlug) είναι προαιρετικά: μόνο για μαθήματα με παλιές διαδρομές.
 * Το lesson είναι προαιρετικό και προέρχεται από το ίδιο manifest· οι αναφορές του σε cards / quiz IDs
 * ελέγχονται έναντι του study του ίδιου μαθήματος.
 */

export const MANIFEST_KEYS = Object.freeze(['id', 'terms', 'units', 'topics', 'study', 'exam', 'docs', 'slides', 'provenance'])
const REQUIRED = ['id', 'units', 'topics', 'study', 'docs', 'provenance']
const UNIT_KEYS = ['id', 'order', 'label', 'title', 'kind', 'legacy']
const TOPIC_KEYS = ['id', 'unit', 'legacySlug', 'title', 'lesson']
const STUDY_KEYS = ['categories', 'unitCategories', 'flashcards', 'quizQuestions', 'getCategoryLabel', 'examQuestions']
const DOC_KEYS = ['id', 'unit', 'kind', 'path', 'provenance']
const LESSON_KEYS = ['intro', 'sections', 'focusAreas', 'keywords', 'sourceNote', 'sourcePage', 'categoryId', 'flashcards', 'lessonQuizIds', 'progressChecklist', 'traps', 'memoryHackLines', 'examQuestions', 'pptRange', 'sourceLinks', 'accent']
const LESSON_SECTION_KEYS = ['id', 'title', 'body']
const LESSON_TRAP_KEYS = ['id', 'wrong', 'correct']
const LESSON_EXAM_KEYS = ['id', 'question', 'idealAnswer']
const EXAM_KEYS = ['source', 'closedNotes', 'openQuestions', 'formatAnnounced', 'earliestDate', 'mock', 'guidance', 'finalReview', 'units']
const EXAM_MOCK_KEYS = ['mcq', 'tf', 'minutes']
const EXAM_UNIT_KEYS = { in: ['scope', 'material', 'reading', 'reviewTopic'], out: ['scope'] }
const TERM_KEYS = ['unit', 'units', 'unitShort']
const QUESTION_TYPES = new Set(['mcq', 'tf'])

/**
 * Slugs που δεν μπορεί να πάρει ένα θέμα με legacy διαδρομή: είναι τα παλιά εργαλεία της unit (/<route>/<tool>) και θα
 * συγκρούονταν με αυτά. Ίδια με το LEGACY_TOOLS του routing (ένα test ελέγχει ότι ταυτίζονται).
 */
export const RESERVED_LEGACY_SLUGS = Object.freeze(['flashcards', 'quiz', 'exam', 'review'])

import { DEFAULT_TERMS, courseTerms } from './terms.js'
export { DEFAULT_TERMS, courseTerms } from './terms.js'

// Ίδιοι κανόνες με τα courseId / localId του ακαδημαϊκού καταλόγου (ids.js)· εδώ χωρίς import: το module μένει αυτόνομο.
const COURSE_ID_RE = /^[a-z][a-z0-9-]*$/
const LOCAL_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/
const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T00:00:00Z`).toJSON()?.slice(0, 10) === v
const isText = (v) => typeof v === 'string' && v.trim().length > 0
const list = (v) => (Array.isArray(v) ? v : [])

// Τμήματα paths/routes: μη κενά, όχι «.» / «..», χωρίς κενά, «\», «:», «?», «#» (ο browser κανονικοποιεί ή ερμηνεύει
// αλλιώς τέτοια τμήματα· «:» = γράμμα δίσκου ή scheme).
const SEGMENT_RE = /^[^\s\\:?#/]+$/
// «.» / «..» και σε encoded γραφή (%2e, %2E, .%2e, %2e%2e …): ο browser τα κανονικοποιεί σαν «.» / «..».
const DOT_SEGMENT_RE = /^(?:\.|%2e){1,2}$/i
const validSegments = (segments) => segments.length > 0 && segments.every((x) => SEGMENT_RE.test(x) && !DOT_SEGMENT_RE.test(x))
/**
 * legacy route: «/τμήμα/τμήμα…», και ήδη στην κανονική μορφή του browser (WHATWG URL): ό,τι θα ξανάγραφε ο browser —
 * encoded «.» / «..» (%2e, .%2e, %2E%2E …), μη ASCII χαρακτήρες — δεν θα ταίριαζε ποτέ με τη διαδρομή που φτάνει στο
 * routing ή θα γινόταν alias άλλης διαδρομής.
 */
const isCanonicalPath = (r) => {
  try {
    return new URL(r, 'http://legacy.invalid').pathname === r
  } catch {
    return false
  }
}
const isLegacyRoute = (r) => typeof r === 'string' && r.startsWith('/') && validSegments(r.slice(1).split('/')) && isCanonicalPath(r)
/** path σχετικό με το public/: «τμήμα/τμήμα…». */
const isPublicPath = (p) => typeof p === 'string' && validSegments(p.split('/'))

/** Ids καρτών και ερωτήσεων κουίζ (για το μητρώο IDs). */
export const manifestIds = (manifest) => ({
  cards: list(manifest?.study?.flashcards).map((x) => x?.id),
  questions: list(manifest?.study?.quizQuestions).map((x) => x?.id),
})

/**
 * @param {unknown} m  manifest μαθήματος
 * @returns {string[]} σφάλματα (κενό = έγκυρο)
 */
export function checkCourseContent(m) {
  if (!isObj(m)) return ['manifest: αναμενόταν αντικείμενο']
  const errors = []
  const err = (msg) => errors.push(msg)
  const unknownKeys = (obj, allowed, where) => {
    for (const k of Object.keys(obj)) if (!allowed.includes(k)) err(`${where}: άγνωστο πεδίο «${k}»`)
  }
  const texts = (obj, fields, where) => {
    for (const f of fields) if (!isText(obj?.[f])) err(`${where}: λείπει ή είναι κενό το «${f}»`)
  }

  unknownKeys(m, MANIFEST_KEYS, 'manifest')
  for (const k of REQUIRED) if (!(k in m)) err(`manifest: λείπει το «${k}»`)
  if (typeof m.id !== 'string' || !COURSE_ID_RE.test(m.id)) err(`manifest: άκυρο id μαθήματος ${JSON.stringify(m.id)}`)

  // --- Ορολογία ---
  if ('terms' in m) {
    if (!isObj(m.terms)) err('terms: αναμενόταν αντικείμενο')
    else {
      unknownKeys(m.terms, TERM_KEYS, 'terms')
      for (const k of TERM_KEYS) if (k in m.terms && !isText(m.terms[k])) err(`terms: κενό ή άκυρο «${k}»`)
    }
  }

  // --- Units ---
  const units = list(m.units)
  if (!units.length) err('units: χρειάζεται τουλάχιστον μία unit')
  const unitIds = new Set()
  const orders = new Set()
  const legacyUnits = new Set()
  for (const u of units) {
    const w = `unit «${u?.id}»`
    if (!isObj(u)) {
      err('units: αναμενόταν αντικείμενο')
      continue
    }
    unknownKeys(u, UNIT_KEYS, w)
    if (typeof u.id !== 'string' || !SLUG_RE.test(u.id)) err(`${w}: άκυρο id`)
    else if (unitIds.has(u.id)) err(`units: διπλό unit id «${u.id}»`)
    unitIds.add(u.id)
    if (!Number.isInteger(u.order)) err(`${w}: το order πρέπει να είναι ακέραιος`)
    else if (orders.has(u.order)) err(`units: διπλό order ${u.order}`)
    orders.add(u.order)
    texts(u, ['label', 'title', 'kind'], w)
    if ('legacy' in u) {
      const r = u.legacy?.route
      if (!isObj(u.legacy) || Object.keys(u.legacy).join() !== 'route' || !isLegacyRoute(r)) {
        err(`${w}: άκυρο legacy.route (αναμενόταν { route: '/τμήμα/…' } στην κανονική μορφή του browser: τμήματα μη κενά, όχι «.» / «..» ούτε encoded (%2e), χωρίς «\\», «:», «?», «#» και τελικό «/»)`)
      } else legacyUnits.add(u.id)
    }
  }

  // --- Θέματα ---
  const topics = list(m.topics)
  if (!Array.isArray(m.topics)) err('topics: αναμενόταν πίνακας')
  const topicIds = new Set()
  const topicUnit = new Map()
  for (const t of topics) {
    const w = `topic «${t?.id}»`
    if (!isObj(t)) {
      err('topics: αναμενόταν αντικείμενο')
      continue
    }
    unknownKeys(t, TOPIC_KEYS, w)
    if ('title' in t && !isText(t.title)) err(`${w}: το title πρέπει να είναι μη κενό κείμενο`)
    if ('lesson' in t) {
      if (!isText(t.title)) err(`${w}: απαιτείται title όταν δηλώνεται lesson`)
      checkTopicLesson(t.lesson, w, m.study, err, unknownKeys, texts)
    }
    if (typeof t.id !== 'string' || !SLUG_RE.test(t.id)) err(`${w}: άκυρο id`)
    else if (topicIds.has(t.id)) err(`topics: διπλό topic id «${t.id}»`)
    topicIds.add(t.id)
    if (!unitIds.has(t.unit)) err(`${w}: άγνωστη unit «${t.unit}»`)
    else topicUnit.set(t.id, t.unit)
    if ('legacySlug' in t) {
      if (typeof t.legacySlug !== 'string' || !SLUG_RE.test(t.legacySlug)) err(`${w}: άκυρο legacySlug ${JSON.stringify(t.legacySlug)} (πεζά, ψηφία, «-»)`)
      else if (RESERVED_LEGACY_SLUGS.includes(t.legacySlug)) err(`${w}: το legacySlug «${t.legacySlug}» είναι δεσμευμένο (εργαλείο της unit: ${RESERVED_LEGACY_SLUGS.join(', ')})`)
      else if (unitIds.has(t.unit) && !legacyUnits.has(t.unit)) err(`${w}: legacySlug χωρίς legacy.route στην unit «${t.unit}»`)
    }
  }
  for (const id of unitIds) if (![...topicUnit.values()].includes(id)) err(`unit «${id}»: κανένα θέμα`)

  // Όλες οι legacy διαδρομές του μαθήματος (unit, εργαλεία, θέματα), όπως θα τις χτίσει το routing: καμία δύο φορές —
  // αλλιώς το routing αποτυγχάνει στη φόρτωση. Ο ΜΟΝΑΔΙΚΟΣ έλεγχος διπλών legacy διαδρομών (ίδιο route, ίδιο slug, route
  // μέσα στις διαδρομές άλλης unit)· ένα μήνυμα ανά ζεύγος.
  for (const e of legacyCollisions(legacyRouteEntries(m).map((x) => ({ ...x, label: x.owner })))) err(e)

  // --- Μελέτη ---
  const s = m.study
  if (!isObj(s)) err('study: αναμενόταν αντικείμενο')
  else checkStudy(s, unitIds, err, unknownKeys, texts)

  // --- Τελική εξέταση (προαιρετικά) ---
  if ('exam' in m) checkExam(m.exam, unitIds, new Map(list(m.topics).map((t) => [t?.id, t?.unit])), s, err, unknownKeys, texts)

  // --- Έγγραφα ---
  if (!Array.isArray(m.docs)) err('docs: αναμενόταν πίνακας')
  const docIds = new Set()
  for (const d of list(m.docs)) {
    const w = `έγγραφο «${d?.id}»`
    if (!isObj(d)) {
      err('docs: αναμενόταν αντικείμενο')
      continue
    }
    unknownKeys(d, DOC_KEYS, w)
    if (typeof d.id !== 'string' || !SLUG_RE.test(d.id)) err(`${w}: άκυρο id`)
    else if (docIds.has(d.id)) err(`docs: διπλό έγγραφο «${d.id}»`)
    docIds.add(d.id)
    if (!unitIds.has(d.unit)) err(`${w}: άγνωστη unit «${d.unit}»`)
    texts(d, ['kind'], w)
    if (!isPublicPath(d.path)) err(`${w}: άκυρο path (σχετικό με το public/ με «/»: τμήματα μη κενά, όχι «.» / «..» ούτε encoded (%2e), χωρίς «\\», «:», «?», «#»)`)
    checkProvenance(d.provenance, `${w} provenance`, err)
  }

  // --- Διαφάνειες (προαιρετικά) ---
  if ('slides' in m) {
    const sl = m.slides
    if (!isObj(sl) || !isObj(sl.decks) || !isObj(sl.byTopic)) err('slides: αναμενόταν { decks: {}, byTopic: {} }')
    else {
      unknownKeys(sl, ['decks', 'byTopic', 'topicDecks'], 'slides')
      const topicDecks = isObj(sl.topicDecks) ? sl.topicDecks : {}
      if ('topicDecks' in sl && !isObj(sl.topicDecks)) err('slides.topicDecks: αναμενόταν αντικείμενο')
      for (const [t, deck] of Object.entries(topicDecks)) {
        if (!Object.hasOwn(sl.byTopic, t)) err(`slides.topicDecks «${t}»: το θέμα δεν έχει διαφάνειες στο byTopic`)
        if (!isText(deck)) err(`slides.topicDecks «${t}»: κενό deck`)
      }
      for (const [u, deck] of Object.entries(sl.decks)) {
        if (!unitIds.has(u)) err(`slides.decks: άγνωστη unit «${u}»`)
        if (!isText(deck)) err(`slides.decks «${u}»: κενό deck`)
      }
      for (const [t, nums] of Object.entries(sl.byTopic)) {
        if (!topicIds.has(t)) {
          err(`slides.byTopic: άγνωστο θέμα «${t}»`)
          continue
        }
        if (!Array.isArray(nums) || !nums.length || !nums.every((n) => Number.isInteger(n) && n > 0)) {
          err(`slides.byTopic «${t}»: αναμενόταν μη κενός πίνακας θετικών ακεραίων`)
        }
        const u = topicUnit.get(t)
        if (u && !Object.hasOwn(sl.decks, u) && !Object.hasOwn(topicDecks, t)) err(`slides.byTopic «${t}»: η unit «${u}» δεν έχει deck`)
      }
    }
  }

  // --- Provenance μαθήματος ---
  checkProvenance(m.provenance, 'provenance', err)

  return errors
}

function checkTopicLesson(lesson, where, study, err, unknownKeys, texts) {
  if (!isObj(lesson)) {
    err(where + ' lesson: αναμενόταν αντικείμενο')
    return
  }
  unknownKeys(lesson, LESSON_KEYS, where + ' lesson')
  if ('intro' in lesson && !isText(lesson.intro)) err(where + ' lesson: το intro πρέπει να είναι μη κενό κείμενο')
  if ('pptRange' in lesson && typeof lesson.pptRange !== 'string') err(where + ' lesson: το pptRange πρέπει να είναι κείμενο')
  if ('sourceLinks' in lesson) {
    const links = lesson.sourceLinks
    if (!Array.isArray(links) || !links.length || !links.every((link) => isObj(link) && isText(link.label) && /^https:\/\/[^\s]+$/.test(link.url))) {
      err(where + ' lesson.sourceLinks: αναμενόταν μη κενός πίνακας { label, url } με https')
    }
  }
  if ('accent' in lesson && !['sky', 'emerald', 'violet'].includes(lesson.accent)) err(where + ' lesson: άκυρο accent')
  if ('sourcePage' in lesson && (!Number.isInteger(lesson.sourcePage) || lesson.sourcePage < 1)) err(where + ' lesson: το sourcePage πρέπει να είναι θετικός ακέραιος')
  if ('categoryId' in lesson && !list(study?.categories).some((item) => item?.id === lesson.categoryId)) err(where + ' lesson: άγνωστη κατηγορία «' + lesson.categoryId + '»')

  for (const field of ['focusAreas', 'keywords', 'progressChecklist', 'memoryHackLines']) {
    if (!(field in lesson)) continue
    if (!Array.isArray(lesson[field]) || lesson[field].some((item) => !isText(item))) err(where + ' lesson.' + field + ': αναμενόταν πίνακας μη κενών κειμένων')
  }
  if ('sourceNote' in lesson && !isText(lesson.sourceNote)) err(where + ' lesson: το sourceNote πρέπει να είναι μη κενό κείμενο')

  if ('sections' in lesson) {
    if (!Array.isArray(lesson.sections)) err(where + ' lesson.sections: αναμενόταν πίνακας')
    else {
      const ids = new Set()
      for (const [index, section] of lesson.sections.entries()) {
        const label = where + ' lesson section ' + (index + 1)
        if (!isObj(section)) { err(label + ': αναμενόταν αντικείμενο'); continue }
        unknownKeys(section, LESSON_SECTION_KEYS, label)
        texts(section, ['title', 'body'], label)
        if ('id' in section) {
          if (!isText(section.id)) err(label + ': το id πρέπει να είναι μη κενό κείμενο')
          else if (ids.has(section.id)) err(where + ' lesson.sections: διπλό id «' + section.id + '»')
          ids.add(section.id)
        }
      }
    }
  }

  const checkReferences = (field, knownIds, label) => {
    if (!(field in lesson)) return
    if (!Array.isArray(lesson[field])) { err(where + ' lesson.' + field + ': αναμενόταν πίνακας'); return }
    const ids = new Set()
    for (const id of lesson[field]) {
      if (!isText(id)) { err(where + ' lesson.' + field + ': απαιτούνται ids μη κενού κειμένου'); continue }
      if (!knownIds.has(id)) err(where + ' lesson.' + field + ': άγνωστη ' + label + ' «' + id + '»')
      if (ids.has(id)) err(where + ' lesson.' + field + ': διπλό id «' + id + '»')
      ids.add(id)
    }
  }
  checkReferences('flashcards', new Set(list(study?.flashcards).map((item) => item?.id)), 'κάρτα')
  checkReferences('lessonQuizIds', new Set(list(study?.quizQuestions).map((item) => item?.id)), 'ερώτηση κουίζ')

  if ('traps' in lesson) {
    if (!Array.isArray(lesson.traps)) err(where + ' lesson.traps: αναμενόταν πίνακας')
    else for (const [index, trap] of lesson.traps.entries()) {
      const label = where + ' lesson trap ' + (index + 1)
      if (!isObj(trap)) { err(label + ': αναμενόταν αντικείμενο'); continue }
      unknownKeys(trap, LESSON_TRAP_KEYS, label)
      texts(trap, ['wrong', 'correct'], label)
      if ('id' in trap && !isText(trap.id)) err(label + ': το id πρέπει να είναι μη κενό κείμενο')
    }
  }

  if ('examQuestions' in lesson) {
    if (!Array.isArray(lesson.examQuestions)) err(where + ' lesson.examQuestions: αναμενόταν πίνακας')
    else {
      const ids = new Set()
      for (const [index, question] of lesson.examQuestions.entries()) {
        const label = where + ' lesson exam question ' + (index + 1)
        if (!isObj(question)) { err(label + ': αναμενόταν αντικείμενο'); continue }
        unknownKeys(question, LESSON_EXAM_KEYS, label)
        texts(question, ['id', 'question', 'idealAnswer'], label)
        if (ids.has(question.id)) err(where + ' lesson.examQuestions: διπλό id «' + question.id + '»')
        ids.add(question.id)
      }
    }
  }
}
function checkProvenance(p, where, err) {
  if (!isObj(p) || !['original', 'licensed', 'legacy'].includes(p.origin)) {
    err(`${where}: άκυρο origin (original | licensed | legacy)`)
  } else if (p.origin === 'original') {
    if (p.license !== 'own') err(`${where} original: αναμενόταν license «own»`)
    if (!isText(p.author)) err(`${where} original: λείπει το «author»`)
  } else if (p.origin === 'licensed') {
    if (!isText(p.source)) err(`${where} licensed: λείπει το «source»`)
    if (!isText(p.license) && !isText(p.permission)) err(`${where} licensed: λείπει «license» ή «permission»`)
    if (!isText(p.attribution)) err(`${where} licensed: λείπει το «attribution»`)
  } else if (typeof p.reviewed !== 'boolean') {
    err(`${where} legacy: αναμενόταν «reviewed» (true | false)`)
  }
}

function checkExam(exam, unitIds, unitOfTopic, study, err, unknownKeys, texts) {
  if (!isObj(exam)) return err('exam: αναμενόταν αντικείμενο')
  unknownKeys(exam, EXAM_KEYS, 'exam')
  texts(exam, ['source'], 'exam')
  if (typeof exam.closedNotes !== 'boolean') err('exam: το closedNotes πρέπει να είναι true ή false')
  if ('formatAnnounced' in exam && typeof exam.formatAnnounced !== 'boolean') err('exam: το formatAnnounced πρέπει να είναι true ή false')
  if ('earliestDate' in exam && !isDate(exam.earliestDate)) err('exam: το earliestDate πρέπει να είναι ημερομηνία YYYY-MM-DD')
  if (!Number.isInteger(exam.openQuestions) || exam.openQuestions < 1) err('exam: το openQuestions πρέπει να είναι θετικός ακέραιος')
  if ('mock' in exam) {
    if (!isObj(exam.mock)) err('exam.mock: αναμενόταν αντικείμενο')
    else {
      unknownKeys(exam.mock, EXAM_MOCK_KEYS, 'exam.mock')
      if (!Number.isInteger(exam.mock.mcq) || exam.mock.mcq < 1) err('exam.mock: το mcq πρέπει να είναι θετικός ακέραιος')
      if (!Number.isInteger(exam.mock.tf) || exam.mock.tf < 0) err('exam.mock: το tf πρέπει να είναι μη αρνητικός ακέραιος')
      if ('minutes' in exam.mock && (!Number.isInteger(exam.mock.minutes) || exam.mock.minutes < 1)) err('exam.mock: το minutes πρέπει να είναι θετικός ακέραιος')
    }
  }
  if (!Array.isArray(exam.guidance) || !exam.guidance.length || !exam.guidance.every(isText)) err('exam: το guidance πρέπει να είναι μη κενός πίνακας κειμένων')
  if ('finalReview' in exam && !unitOfTopic.has(exam.finalReview)) err(`exam: άγνωστο topic στο finalReview «${exam.finalReview}»`)
  if (!isObj(exam.units)) return err('exam.units: αναμενόταν αντικείμενο')
  for (const u of Object.keys(exam.units)) if (!unitIds.has(u)) err(`exam.units: άγνωστη unit «${u}»`)
  for (const u of unitIds) {
    const w = `exam.units «${u}»`
    const entry = exam.units[u]
    if (!Object.hasOwn(exam.units, u)) err(`exam.units: λείπει η unit «${u}»`)
    else if (!isObj(entry) || !Object.hasOwn(EXAM_UNIT_KEYS, entry.scope)) err(`${w}: άκυρο scope (in | out)`)
    else {
      unknownKeys(entry, EXAM_UNIT_KEYS[entry.scope], w)
      if (entry.scope === 'out') continue
      if (!['full', 'partial'].includes(entry.material)) err(`${w}: άκυρο material (full | partial)`)
      texts(entry, ['reading'], w)
      if ('reviewTopic' in entry && unitOfTopic.get(entry.reviewTopic) !== u) err(`${w}: το reviewTopic «${entry.reviewTopic}» δεν είναι topic της unit`)
      if (!list(study?.unitCategories?.[u]).length) err(`${w}: εντός ύλης χωρίς κατηγορίες μελέτης`)
    }
  }
}

function checkStudy(s, unitIds, err, unknownKeys, texts) {
  unknownKeys(s, STUDY_KEYS, 'study')
  for (const k of STUDY_KEYS) if (!(k in s)) err(`study: λείπει το «${k}»`)

  // Κατηγορίες
  const categories = new Map()
  for (const c of list(s.categories)) {
    if (!isObj(c) || !isText(c.id) || !isText(c.label)) {
      err(`κατηγορία «${c?.id}»: αναμενόταν { id, label } με μη κενό label`)
      continue
    }
    if (categories.has(c.id)) err(`διπλή κατηγορία «${c.id}»`)
    categories.set(c.id, c.label)
  }
  const used = new Set()
  if (!isObj(s.unitCategories)) err('study.unitCategories: αναμενόταν αντικείμενο')
  else {
    for (const u of Object.keys(s.unitCategories)) if (!unitIds.has(u)) err(`unitCategories: άγνωστη unit «${u}»`)
    for (const u of unitIds) {
      if (!Object.hasOwn(s.unitCategories, u)) {
        err(`unitCategories: λείπει η unit «${u}»`)
        continue
      }
      for (const c of list(s.unitCategories[u])) {
        if (!categories.has(c?.id)) err(`unitCategories ${u}: άγνωστη κατηγορία «${c?.id}»`)
        else if (categories.get(c.id) !== c.label) err(`unitCategories ${u}: η κατηγορία «${c.id}» έχει άλλη ετικέτα`)
        used.add(c?.id)
      }
    }
  }
  for (const id of categories.keys()) if (!used.has(id)) err(`κατηγορία «${id}»: σε καμία unit`)
  if (typeof s.getCategoryLabel !== 'function') err('study.getCategoryLabel: αναμενόταν συνάρτηση')

  // Κάρτες και ερωτήσεις: ένα id μοναδικό και στους δύο τύπους (μητρώο IDs).
  const seen = new Map()
  const claim = (id, type, w) => {
    if (typeof id !== 'string' || !LOCAL_ID_RE.test(id)) return err(`${w}: άκυρο id`)
    if (seen.get(id) === type) err(`${type === 'κάρτα' ? 'κάρτες' : 'ερωτήσεις'}: διπλό id «${id}»`)
    else if (seen.has(id)) err(`το id «${id}» είναι και κάρτα και ερώτηση`)
    seen.set(id, type)
  }
  const category = (x, w) => {
    if (isText(x?.categoryId) && !categories.has(x.categoryId)) err(`${w}: άγνωστη κατηγορία «${x.categoryId}»`)
  }
  for (const f of list(s.flashcards)) {
    const w = `κάρτα «${f?.id}»`
    claim(f?.id, 'κάρτα', w)
    texts(f, ['categoryId', 'front', 'back'], w)
    category(f, w)
  }
  for (const q of list(s.quizQuestions)) {
    const w = `ερώτηση «${q?.id}»`
    claim(q?.id, 'ερώτηση', w)
    texts(q, ['categoryId', 'question', 'explanation'], w)
    category(q, w)
    if (!QUESTION_TYPES.has(q?.type)) err(`${w}: άκυρος τύπος «${q?.type}» (mcq | tf)`)
    const opts = q?.options
    if (!Array.isArray(opts) || opts.length < 2) err(`${w}: χρειάζονται τουλάχιστον 2 επιλογές`)
    else {
      if (opts.some((o) => !isText(o))) err(`${w}: κενή επιλογή`)
      if (new Set(opts).size !== opts.length) err(`${w}: διπλές επιλογές`)
      if (q.type === 'tf' && opts.length !== 2) err(`${w}: ερώτηση Σ/Λ με ${opts.length} επιλογές`)
      if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex >= opts.length) {
        err(`${w}: άκυρο correctIndex ${JSON.stringify(q.correctIndex)} για ${opts.length} επιλογές`)
      }
    }
  }

  // Ερωτήσεις ανάπτυξης ανά unit
  if (!isObj(s.examQuestions)) return err('study.examQuestions: αναμενόταν αντικείμενο')
  for (const u of Object.keys(s.examQuestions)) if (!unitIds.has(u)) err(`examQuestions: άγνωστη unit «${u}»`)
  const examIds = new Set()
  for (const u of unitIds) {
    if (!Object.hasOwn(s.examQuestions, u)) {
      err(`examQuestions: λείπει η unit «${u}»`)
      continue
    }
    const get = s.examQuestions[u]
    if (typeof get !== 'function') {
      err(`examQuestions «${u}»: αναμενόταν συνάρτηση`)
      continue
    }
    const qs = get()
    if (!Array.isArray(qs)) {
      err(`examQuestions «${u}»: αναμενόταν πίνακας`)
      continue
    }
    for (const q of qs) {
      const w = `ερώτηση ανάπτυξης «${q?.id}» (${u})`
      if (typeof q?.id !== 'string' || !LOCAL_ID_RE.test(q.id)) err(`${w}: άκυρο id`)
      else if (examIds.has(q.id)) err(`ερώτηση ανάπτυξης: διπλό id «${q.id}»`)
      examIds.add(q?.id)
      texts(q, ['question', 'idealAnswer'], w)
    }
  }
}

/**
 * Οι legacy διαδρομές ενός manifest όπως θα τις χτίσει το routing (buildLegacyRoutes): για κάθε unit με έγκυρο route το
 * ίδιο το route και τα εργαλεία της, για κάθε θέμα με έγκυρο, μη δεσμευμένο slug το route του. Άκυρα μέρη παραλείπονται
 * (αναφέρονται ήδη από τον έλεγχο του manifest).
 * @returns {{ key: string, owner: string }[]}
 */
function legacyRouteEntries(m) {
  const out = []
  const routeOf = new Map()
  for (const u of list(m?.units)) {
    if (!isObj(u) || typeof u.id !== 'string' || !isObj(u.legacy) || !isLegacyRoute(u.legacy.route)) continue
    routeOf.set(u.id, u.legacy.route)
    out.push({ key: u.legacy.route, owner: `unit «${u.id}»` })
    for (const tool of RESERVED_LEGACY_SLUGS) out.push({ key: `${u.legacy.route}/${tool}`, owner: `unit «${u.id}»` })
  }
  for (const t of list(m?.topics)) {
    const slug = t?.legacySlug
    if (!isObj(t) || !routeOf.has(t.unit) || typeof slug !== 'string' || !SLUG_RE.test(slug) || RESERVED_LEGACY_SLUGS.includes(slug)) continue
    out.push({ key: `${routeOf.get(t.unit)}/${slug}`, owner: `topic «${t.id}»` })
  }
  return out
}

/** Μηνύματα για κλειδιά που εμφανίζονται δύο φορές· ένα ανά ζεύγος ιδιοκτητών (με `course`: μόνο ανάμεσα σε μαθήματα). */
function legacyCollisions(entries) {
  const first = new Map()
  const reported = new Set()
  const errors = []
  for (const e of entries) {
    const prev = first.get(e.key)
    if (!prev) {
      first.set(e.key, e)
      continue
    }
    const pair = `${prev.label}\u0000${e.label}`
    if (prev.label === e.label || (e.course !== undefined && prev.course === e.course) || reported.has(pair)) continue
    reported.add(pair)
    errors.push(`σύγκρουση legacy διαδρομής «${e.key}»: ${prev.label} και ${e.label}`)
  }
  return errors
}

/**
 * Έλεγχος ΟΛΩΝ των manifests μαζί (το routing χτίζει έναν πίνακα για όλα τα μαθήματα): διπλό courseId, legacy διαδρομή
 * που συγκρούεται ανάμεσα σε μαθήματα. Δεν επαναλαμβάνει τον έλεγχο κάθε manifest (checkCourseContent).
 * @param {readonly unknown[]} manifests
 * @returns {string[]} σφάλματα (κενό = έγκυρα μαζί)
 */
export function checkCoursesTogether(manifests) {
  const errors = []
  const ids = new Set()
  for (const m of list(manifests)) {
    if (ids.has(m?.id)) errors.push(`διπλό μάθημα «${m?.id}»`)
    ids.add(m?.id)
  }
  // Μόνο συγκρούσεις ανάμεσα σε ΔΙΑΦΟΡΕΤΙΚΑ μαθήματα· οι εσωτερικές αναφέρονται από το checkCourseContent.
  const entries = list(manifests).flatMap((m) => legacyRouteEntries(m).map((x) => ({ ...x, course: m?.id, label: `μάθημα «${m?.id}» (${x.owner})` })))
  errors.push(...legacyCollisions(entries))
  return errors
}
