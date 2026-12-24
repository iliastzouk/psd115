import { useEffect, useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { getCourseExam } from '../core/routing/catalog.js'
import { courseUnits, courseUnitWords } from '../core/routing/navigation.js'
import { studyPath } from '../core/routing/paths.js'
import { unitScope } from '../core/routing/scope.js'
import { STUDY_CONTENT } from '../core/study/content.js'
import { buildMockExam, gradeMockExam } from '../core/study/mockExam.js'
import { clockNotice, clockText, mockIntroLines } from '../components/examDisplay.js'
import SectionCard from '../components/SectionCard.jsx'

const primary = 'touch-manipulation rounded-xl bg-teal-700 text-white px-5 text-sm font-medium min-h-[48px] hover:bg-teal-800'

function ClosedQuestion({ question, number, answer, submitted, onAnswer }) {
  const correct = answer === question.correctIndex
  return (
    <fieldset className="rounded-xl border border-slate-200 dark:border-slate-600 p-4 min-w-0" disabled={submitted}>
      <legend className="sr-only">Ερώτηση {number}</legend>
      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{number}. {question.question}</p>
      <div className="mt-3 space-y-2">
        {question.options.map((option, index) => {
          const chosen = answer === index
          let look = chosen ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/40' : 'border-slate-200 dark:border-slate-600'
          if (submitted && index === question.correctIndex) look = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
          else if (submitted && chosen) look = 'border-rose-400 bg-rose-50 dark:bg-rose-950/30'
          return (
            <label key={option} className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 min-h-[48px] text-sm text-slate-800 dark:text-slate-100 ${submitted ? '' : 'cursor-pointer'} ${look}`}>
              <input type="radio" name={question.id} checked={chosen} onChange={() => onAnswer(question.id, index)} className="size-4 shrink-0 accent-teal-700" />
              <span>{option}</span>
            </label>
          )
        })}
      </div>
      {submitted ? (
        <p className="mt-3 text-sm text-slate-700 dark:text-slate-200">
          <strong>{answer === undefined ? 'Αναπάντητη.' : correct ? 'Σωστό.' : 'Λάθος.'}</strong> {question.explanation}
        </p>
      ) : null}
    </fieldset>
  )
}

function OpenQuestion({ question, number, text, submitted, onText }) {
  const id = `open-${question.id}`
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-600 p-4 space-y-3">
      <label htmlFor={id} className="block text-sm font-medium text-slate-900 dark:text-slate-100">{number}. {question.question}</label>
      <textarea
        id={id}
        rows={8}
        value={text}
        readOnly={submitted}
        onChange={(event) => onText(question.id, event.target.value)}
        className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 p-3 text-base sm:text-sm text-slate-900 dark:text-slate-100"
      />
      {submitted ? (
        <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3 text-sm text-slate-800 dark:text-slate-100">
          <p className="font-semibold">Πρότυπη απάντηση</p>
          <p className="mt-1 whitespace-pre-line leading-relaxed">{question.idealAnswer}</p>
        </div>
      ) : null}
    </div>
  )
}

/** Ρολόι της προσομοίωσης. Ο αναγνώστης οθόνης ακούει μόνο τις ειδοποιήσεις, όχι κάθε δευτερόλεπτο. */
function ExamClock({ endsAt }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const left = endsAt - now
  const notice = clockNotice(left)
  return (
    <div data-testid="mock-clock" className={`rounded-xl border px-4 py-3 text-sm ${notice ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100' : 'border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'}`}>
      <p>Χρόνος που απομένει: <strong className="tabular-nums" role="timer">{clockText(left)}</strong></p>
      <p role="status" className="font-medium">{notice}</p>
    </div>
  )
}

function Result({ result, courseId, unitLabel }) {
  const words = courseUnitWords(courseId)
  return (
    <SectionCard title="Αποτέλεσμα">
      <div className="space-y-3" data-testid="mock-result">
        <p className="text-2xl font-bold text-slate-900 dark:text-white">{result.correct} / {result.total} σωστές</p>
        <p className="text-sm text-slate-700 dark:text-slate-200">
          Λάθος: {result.wrong}. Αναπάντητες: {result.blank}. Τις ανοιχτές ερωτήσεις τις ελέγχεις εσύ, με βάση την πρότυπη απάντηση.
        </p>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Ανά {words.one}, πρώτα οι πιο αδύναμες</h3>
        <ul className="grid gap-2 sm:grid-cols-2">
          {result.byUnit.map((unit) => (
            <li key={unit.unitId}>
              <Link to={studyPath('quiz', unitScope(courseId, unit.unitId))} className="flex items-center justify-between min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-sm text-slate-800 dark:text-slate-100 hover:border-teal-400">
                <span>{unitLabel(unit.unitId)}</span>
                <span className="tabular-nums">{unit.correct}/{unit.total}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="text-xs text-slate-500 dark:text-slate-400">Οι απαντήσεις μετρούν στην πρόοδο και τα λάθη μπήκαν στην «Επανάληψη λαθών».</p>
      </div>
    </SectionCard>
  )
}

/** Προσομοίωση τελικής εξέτασης (`/study/exam?scope=<μάθημα>`), για μάθημα που δηλώνει `exam` στο manifest. */
export default function MockExam({ courseId }) {
  const { recordAnswer } = useOutletContext()
  const exam = getCourseExam(courseId)
  const units = useMemo(() => courseUnits(courseId).filter((unit) => exam.units[unit.unitId].scope === 'in'), [courseId, exam])
  const [paper, setPaper] = useState(null)
  const [answers, setAnswers] = useState({})
  const [texts, setTexts] = useState({})
  const [result, setResult] = useState(null)
  const [endsAt, setEndsAt] = useState(null)
  const unitLabel = (unitId) => units.find((unit) => unit.unitId === unitId)?.label ?? unitId

  function start() {
    setPaper(buildMockExam({ study: STUDY_CONTENT[courseId], exam }))
    setEndsAt(exam.mock?.minutes ? Date.now() + exam.mock.minutes * 60_000 : null)
    setAnswers({})
    setTexts({})
    setResult(null)
    window.scrollTo(0, 0)
  }
  function submit() {
    for (const question of [...paper.mcq, ...paper.tf]) {
      if (Object.hasOwn(answers, question.id)) recordAnswer(question, answers[question.id])
    }
    setResult(gradeMockExam(paper, answers))
    window.scrollTo(0, 0)
  }

  if (!paper) {
    return (
      <div className="space-y-5" data-testid="mock-intro">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Προσομοίωση εξέτασης</h1>
        <div className="space-y-2 text-sm text-slate-700 dark:text-slate-200">
          {mockIntroLines(exam).map((line) => <p key={line}>{line}</p>)}
          <p>Κλείσε σημειώσεις και κινητό. Αν φύγεις από τη σελίδα πριν υποβάλεις, οι απαντήσεις χάνονται.</p>
        </div>
        <button type="button" onClick={start} className={primary}>Έναρξη προσομοίωσης</button>
        <SectionCard title={`Ερωτήσεις ανάπτυξης ανά ${courseUnitWords(courseId).one}`}>
          <ul className="grid gap-2 sm:grid-cols-2">
            {units.map((unit) => (
              <li key={unit.unitId}>
                <Link to={studyPath('exam', unitScope(courseId, unit.unitId))} className="flex items-center min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 hover:border-teal-400">
                  {unit.label}: {unit.title}
                </Link>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    )
  }

  const submitted = result !== null
  const closed = [
    { title: 'Πολλαπλής επιλογής', questions: paper.mcq, from: 1 },
    { title: 'Σωστό ή Λάθος', questions: paper.tf, from: paper.mcq.length + 1 },
  ].filter((part) => part.questions.length)
  const partName = (index) => `Μέρος ${'ΑΒΓ'[index]}`
  const closedTotal = paper.mcq.length + paper.tf.length
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-slate-900 dark:text-white">Προσομοίωση εξέτασης</h1>
      {submitted ? <Result result={result} courseId={courseId} unitLabel={unitLabel} /> : endsAt ? <div className="sticky top-24 z-[5]"><ExamClock key={endsAt} endsAt={endsAt} /></div> : null}
      {closed.map((part, partIndex) => (
        <SectionCard key={part.title} title={`${partName(partIndex)}: ${part.title}`}>
          <div className="space-y-4">
            {part.questions.map((question, index) => (
              <ClosedQuestion
                key={question.id}
                question={question}
                number={part.from + index}
                answer={answers[question.id]}
                submitted={submitted}
                onAnswer={(id, option) => setAnswers((previous) => ({ ...previous, [id]: option }))}
              />
            ))}
          </div>
        </SectionCard>
      ))}
      <SectionCard title={`${partName(closed.length)}: Ανοιχτές ερωτήσεις`}>
        <div className="space-y-4">
          {paper.open.map((question, index) => (
            <OpenQuestion
              key={question.id}
              question={question}
              number={closedTotal + index + 1}
              text={texts[question.id] ?? ''}
              submitted={submitted}
              onText={(id, text) => setTexts((previous) => ({ ...previous, [id]: text }))}
            />
          ))}
        </div>
      </SectionCard>
      {submitted ? (
        <button type="button" onClick={start} className={primary}>Νέα προσομοίωση</button>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={submit} className={primary}>Υποβολή</button>
          <p className="text-sm text-slate-600 dark:text-slate-300" role="status">
            Απαντημένες κλειστές ερωτήσεις: {Object.keys(answers).length} από {closedTotal}
          </p>
        </div>
      )}
    </div>
  )
}
