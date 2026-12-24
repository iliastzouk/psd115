import { useState } from 'react'
import { Link } from 'react-router-dom'

/** Όλη η θεωρία μιας unit σε μία σελίδα, με τη σειρά των θεμάτων. Κλειστή στην αρχή· κενή όταν δεν υπάρχει θεωρία. */
export default function UnitTheory({ topics, words }) {
  const [open, setOpen] = useState(false)
  const withTheory = topics
    .map(({ topicId, title, path, lesson }) => ({
      topicId,
      title,
      path,
      source: lesson?.pptRange,
      sections: [
        ...(lesson?.slideSectionBody ? [{ body: lesson.slideSectionBody }] : []),
        ...(lesson?.sections ?? []),
      ],
    }))
    .filter((topic) => topic.sections.length)
  if (!withTheory.length) return null

  return (
    <section className="rounded-2xl border border-teal-200 dark:border-teal-900 bg-white dark:bg-slate-900 shadow-sm">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="unit-theory"
          onClick={() => setOpen((value) => !value)}
          className="touch-manipulation w-full min-h-[52px] flex items-center justify-between gap-3 px-4 py-3 text-left font-semibold text-slate-900 dark:text-white"
        >
          <span>
            Όλη η θεωρία της {words.of}
            <span className="block text-xs font-normal text-slate-600 dark:text-slate-300 mt-0.5">
              {withTheory.length === 1 ? '1 θέμα' : `${withTheory.length} θέματα`} στη σειρά, για συνεχόμενο διάβασμα
            </span>
          </span>
          <span aria-hidden="true" className="text-teal-700 dark:text-teal-300">{open ? '▲' : '▼'}</span>
        </button>
      </h2>
      {open ? (
        <div id="unit-theory" className="border-t border-slate-200 dark:border-slate-700 divide-y divide-slate-200 dark:divide-slate-700">
          {withTheory.map((topic) => (
            <article key={topic.topicId} className="px-4 py-5 space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white text-balance">{topic.title ?? topic.topicId}</h3>
                {topic.source ? <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{topic.source}</p> : null}
              </div>
              {topic.sections.map((section, index) => (
                <div key={section.id ?? section.title ?? index}>
                  {section.title ? <h4 className="text-sm font-bold text-teal-800 dark:text-teal-200">{section.title}</h4> : null}
                  <p className="mt-1 text-sm text-slate-800 dark:text-slate-100 whitespace-pre-line leading-relaxed">{section.body}</p>
                </div>
              ))}
              <Link to={topic.path} className="inline-flex min-h-[44px] items-center text-sm font-medium text-teal-700 dark:text-teal-300 hover:underline">
                Κάρτες και κουίζ του θέματος →
              </Link>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  )
}
