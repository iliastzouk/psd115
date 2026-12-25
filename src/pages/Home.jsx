import { Link } from 'react-router-dom'
import { courseFinalExam, courseIdentity, courseUnits, courseUnitWords } from '../core/routing/navigation.js'
import { unitPresentation } from './routing/coursePresentation.js'
import { getContentCourse, getCourseExam } from '../core/routing/catalog.js'
import ExamPanel from '../components/ExamPanel.jsx'
import { unitMaterialLabel } from '../components/examDisplay.js'
import { APP_NAME } from '../layouts/courseNav.js'
import { termPath } from '../core/routing/paths.js'

/** Αρχική μαθήματος με περιεχόμενο (`/:courseId`): οι units προέρχονται από την ακαδημαϊκή δομή (course.js). */
export default function Home({ courseId }) {
  const course = courseIdentity(courseId)
  const exam = getCourseExam(courseId)
  const units = courseUnits(courseId)
  const unitTerm = getContentCourse(courseId)?.course.terms?.units ?? 'Ενότητες'
  return (
    <div className="space-y-8 animate-[fadeIn_0.4s_ease-out]">
      <div className="text-center py-10 px-4 rounded-2xl bg-gradient-to-b from-teal-50 to-stone-50 dark:from-teal-950/30 dark:to-slate-900 border border-teal-100 dark:border-teal-900">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700 dark:text-teal-300">{course.code}</p>
        <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white mt-2 text-balance">
          Exam Prep System
        </h1>
        <p className="text-slate-600 dark:text-slate-300 mt-3 max-w-lg mx-auto text-sm sm:text-base">
          Θεωρία, κάρτες, κουίζ, λειτουργία εξέτασης και πρόοδος — δομημένο ανά {courseUnitWords(courseId).one} για εύκολη επέκταση.
        </p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-4 max-w-lg mx-auto">
          {APP_NAME} · όχι επίσημο υλικό ιδρύματος, προσωπική μελέτη.
        </p>
      </div>

      {exam ? (
        <div className="flex justify-center">
          <Link to={termPath('2026F')} className="inline-flex items-center rounded-full border border-teal-200 dark:border-teal-800 px-4 py-2 text-sm font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/30">
            Fall 2026 · Ημερολόγιο εξαμήνου
          </Link>
        </div>
      ) : null}

      {exam ? <ExamPanel courseId={courseId} exam={exam} finalExam={courseFinalExam(courseId)} /> : null}

      <section>
        <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-3">{unitTerm}</h2>
        {/* Τέσσερις στήλες μόνο όσο οι units είναι λίγες: με πολλές, οι μεγάλοι τίτλοι δεν χωρούν στις στενές κάρτες. */}
        <div className={`grid gap-3 sm:grid-cols-2 ${units.length > 4 ? '' : 'lg:grid-cols-4'}`}>
          {units.map((u) => {
            const look = unitPresentation(courseId, u.unitId)
            return (
              <Link
                key={u.unitId}
                to={u.path}
                className={`block rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-sm ${look?.card ?? 'hover:border-teal-400'} transition group`}
              >
                <p className={`text-xs font-medium ${look?.badge ?? 'text-teal-600 dark:text-teal-400'}`}>{unitMaterialLabel(exam?.units[u.unitId])}</p>
                <p className={`text-lg font-bold text-slate-900 dark:text-white mt-1 ${look?.heading ?? ''}`}>
                  {u.label} — {u.title}
                </p>
                {look?.blurb ? <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">{look.blurb}</p> : null}
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
