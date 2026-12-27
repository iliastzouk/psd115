import { useCallback, useMemo, useState } from 'react'
import Flashcard from './Flashcard.jsx'
import SectionCard from './SectionCard.jsx'
import MemoryHack from './MemoryHack.jsx'
import { useTopicChecklist } from '../hooks/useProgress.js'
import { shuffleQuestionOptions } from '../utils/shuffle.js'

function LessonQuizItem({ question: original }) {
  const [question] = useState(() => shuffleQuestionOptions(original))
  const [selected, setSelected] = useState(null)
  const revealed = selected !== null
  const correct = selected === question.correctIndex

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-600 p-4 space-y-2">
      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{question.question}</p>
      <div className="flex flex-col gap-2">
        {question.options.map((option, index) => {
          let className = 'touch-manipulation w-full text-left rounded-lg border px-3 py-2.5 text-sm min-h-[48px] transition '
          if (!revealed) className += selected === index ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40' : 'border-slate-200 dark:border-slate-600'
          else if (index === question.correctIndex) className += 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
          else if (index === selected) className += 'border-rose-400 bg-rose-50 dark:bg-rose-950/30'
          else className += 'border-slate-200 dark:border-slate-700 opacity-50'
          return <button key={index} type="button" disabled={revealed} className={className} onClick={() => setSelected(index)}>{option}</button>
        })}
      </div>
      {revealed && <p className={`text-sm mt-2 p-3 rounded-lg ${correct ? 'bg-emerald-50 dark:bg-emerald-950/25 text-emerald-900 dark:text-emerald-100' : 'bg-amber-50 dark:bg-amber-950/25 text-amber-950 dark:text-amber-100'}`}>{question.explanation}</p>}
    </div>
  )
}

/**
 * Generic lesson renderer for manifest-backed topics.
 * Content is supplied by the course manifest; this component contains no course/week-specific data.
 */
const ACCENTS = {
  sky: { panel: 'from-sky-50 border-sky-100 dark:from-sky-950/40 dark:border-sky-900', label: 'text-sky-700 dark:text-sky-300' },
  emerald: { panel: 'from-emerald-50 border-emerald-100 dark:from-emerald-950/35 dark:border-emerald-900', label: 'text-emerald-700 dark:text-emerald-300' },
  violet: { panel: 'from-violet-50 border-violet-100 dark:from-violet-950/35 dark:border-violet-900', label: 'text-violet-700 dark:text-violet-300' },
}

export default function GenericTopicLesson({ topic, topicFlashcards = [], onMarkFlashSeen, categoryLabel = (id) => id, quizQuestions = [], unitLabel, accent = 'sky', checklistIdPrefix, slideSectionTitle = 'Διάλεξη & διαφάνειες', slideSectionBody, showFlashcards = true }) {
  const checklistItems = topic.progressChecklist ?? []
  const accentClasses = ACCENTS[accent] ?? ACCENTS.sky
  const [checklist, setChecklist] = useTopicChecklist(checklistItems.length)
  const [flashcardIndex, setFlashcardIndex] = useState(0)
  const [openExam, setOpenExam] = useState({})

  const lessonQuizItems = useMemo(() => {
    const byId = new Map(quizQuestions.map((question) => [question.id, question]))
    return (topic.lessonQuizIds ?? []).map((id) => byId.get(id)).filter(Boolean)
  }, [quizQuestions, topic.lessonQuizIds])

  const orderedCards = useMemo(() => {
    const order = (topic.flashcards ?? []).map((card) => typeof card === 'string' ? card : card.id)
    const byId = Object.fromEntries(topicFlashcards.map((card) => [card.id, card]))
    return order.map((id) => byId[id]).filter(Boolean)
  }, [topic.flashcards, topicFlashcards])

  const currentCard = orderedCards[flashcardIndex] ?? orderedCards[0]
  const toggleChecklist = useCallback((index) => {
    setChecklist((previous) => {
      const next = [...previous]
      next[index] = !next[index]
      return next
    })
  }, [setChecklist])
  const nextFlashcard = useCallback(() => setFlashcardIndex((index) => index < orderedCards.length - 1 ? index + 1 : 0), [orderedCards.length])

  return (
    <div className="space-y-5 animate-[fadeIn_0.4s_ease-out]">
      <div className={`text-center py-6 px-4 rounded-2xl bg-gradient-to-b ${accentClasses.panel} to-stone-50 dark:to-slate-900 border`}>
        <p className={`text-xs font-semibold ${accentClasses.label} uppercase tracking-widest`}>{unitLabel}</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 mt-2 text-balance">{topic.title}</h1>
        {topic.pptRange ? <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">{topic.pptRange}</p> : null}
        {topic.sourcePage ? <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">Οδηγός Μελέτης · σελ. {topic.sourcePage}</p> : null}
      </div>

      {topic.sourceLinks?.length ? (
        <SectionCard title="Πρωτότυπα έγγραφα">
          <ul className="space-y-2">
            {topic.sourceLinks.map(({ label, url }) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noopener noreferrer" className="touch-manipulation inline-flex min-h-[44px] items-center text-sm font-medium text-teal-800 dark:text-teal-300 underline underline-offset-2">{label}</a>
              </li>
            ))}
          </ul>
        </SectionCard>
      ) : null}
      {topic.sourceNote ? <div role="note" className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 p-3 text-sm text-amber-950 dark:text-amber-100">{topic.sourceNote}</div> : null}
      {topic.intro ? <SectionCard title="Εισαγωγή"><p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">{topic.intro}</p></SectionCard> : null}
      {slideSectionBody ? <SectionCard title={slideSectionTitle}><p className="text-sm text-slate-800 dark:text-slate-100 whitespace-pre-line leading-relaxed font-medium">{slideSectionBody}</p></SectionCard> : null}
      {topic.sections?.map((section, index) => (
        <SectionCard key={section.id ?? section.title ?? index} title={section.title}>
          <p className="text-sm text-slate-800 dark:text-slate-100 whitespace-pre-line leading-relaxed">{section.body}</p>
        </SectionCard>
      ))}
      {topic.focusAreas?.length ? <SectionCard title="Πεδίο μελέτης"><ul className="list-disc pl-5 space-y-2 text-sm text-slate-800 dark:text-slate-100">{topic.focusAreas.map((item, index) => <li key={index}>{item}</li>)}</ul></SectionCard> : null}
      {topic.keywords?.length ? <SectionCard title="Λέξεις-κλειδιά"><div className="flex flex-wrap gap-2">{topic.keywords.map((word, index) => <span key={index} className="rounded-full border border-slate-200 dark:border-slate-600 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-200">{word}</span>)}</div></SectionCard> : null}
      {topic.traps?.length ? <SectionCard title="Παγίδες εξέτασης"><ul className="space-y-3">{topic.traps.map((trap, index) => <li key={trap.id ?? index} className="text-sm rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 p-4"><p className="font-medium text-rose-800 dark:text-rose-300">ΛΑΘΟΣ: {trap.wrong}</p><p className="mt-2 text-emerald-900 dark:text-emerald-200">ΣΩΣΤΟ: {trap.correct}</p></li>)}</ul></SectionCard> : null}
      {topic.memoryHackLines?.length ? <MemoryHack title="Μνημονικό trick" lines={topic.memoryHackLines} /> : null}

      {showFlashcards ? <SectionCard title="Κάρτες ενότητας">
        {currentCard ? <Flashcard card={currentCard} categoryLabel={categoryLabel(topic.categoryId)} hasNext={flashcardIndex < orderedCards.length - 1} onNext={nextFlashcard} onRestart={() => setFlashcardIndex(0)} onMarkSeen={onMarkFlashSeen} /> : <p className="text-sm text-slate-600 dark:text-slate-300">Δεν βρέθηκαν κάρτες για αυτή την ενότητα.</p>}
      </SectionCard> : null}

      {lessonQuizItems.length ? <SectionCard title="Μίνι κουίζ ενότητας"><div className="space-y-4">{lessonQuizItems.map((question) => <LessonQuizItem key={question.id} question={question} />)}</div></SectionCard> : null}

      {checklistItems.length ? <SectionCard title="Έλεγχος μελέτης"><ul className="space-y-2">{checklistItems.map((line, index) => <li key={index} className="flex gap-3 items-start"><input id={`${checklistIdPrefix ?? `topic-${topic.slug ?? topic.id}`}-chk-${index}`} type="checkbox" checked={!!checklist[index]} onChange={() => toggleChecklist(index)} className="mt-1 size-4 rounded border-slate-300 dark:border-slate-600" /><label htmlFor={`${checklistIdPrefix ?? `topic-${topic.slug ?? topic.id}`}-chk-${index}`} className="text-sm text-slate-800 dark:text-slate-100 cursor-pointer">{line}</label></li>)}</ul></SectionCard> : null}

      {topic.examQuestions?.length ? <SectionCard title="Ερωτήσεις ανάπτυξης (εξέταση)"><ul className="space-y-3">{topic.examQuestions.map((question, index) => { const open = !!openExam[index]; return <li key={question.id} className="rounded-xl border border-slate-200 dark:border-slate-600 overflow-hidden"><button type="button" onClick={() => setOpenExam((previous) => ({ ...previous, [index]: !previous[index] }))} className="w-full text-left px-4 py-3 text-sm font-medium bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 transition">{open ? '▼' : '▶'} {question.question}</button>{open ? <p className="text-sm text-slate-700 dark:text-slate-200 px-4 py-3 border-t border-slate-200 dark:border-slate-600 whitespace-pre-line leading-relaxed">{question.idealAnswer}</p> : null}</li> })}</ul></SectionCard> : null}
    </div>
  )
}
