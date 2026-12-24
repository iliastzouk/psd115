import { Link } from 'react-router-dom'
import { studyPath } from '../core/routing/paths.js'
import { examTime, longDate } from './examDisplay.js'
import SectionCard from './SectionCard.jsx'

/** Τι εξετάζεται, σε ποια μορφή, και οι δύο είσοδοι της προετοιμασίας. Μόνο για μάθημα που δηλώνει `exam`. */
export default function ExamPanel({ courseId, exam, finalExam }) {
  return (
    <SectionCard title="Τελική εξέταση">
      <div className="space-y-4" data-testid="exam-panel">
        {finalExam ? (
          <p className="text-lg font-bold text-slate-900 dark:text-white">
            {longDate(finalExam.date)}{finalExam.time ? `, ${examTime(finalExam.time)}` : ''}
          </p>
        ) : null}
        <p className="text-sm text-slate-700 dark:text-slate-200">
          {exam.formatAnnounced === false
            ? `Η μορφή δεν έχει ανακοινωθεί${exam.closedNotes ? '. Κλειστές σημειώσεις' : ''}.`
            : `Πολλαπλής επιλογής, Σωστό/Λάθος και ${exam.openQuestions} ανοιχτές ερωτήσεις${exam.closedNotes ? ', με κλειστές σημειώσεις' : ''}.`}
        </p>
        <div className="flex flex-wrap gap-2">
          <Link to={studyPath('today', courseId)} className="touch-manipulation inline-flex items-center min-h-[48px] rounded-xl bg-teal-700 px-4 text-sm font-medium text-white hover:bg-teal-800">
            Πρόγραμμα ως την εξέταση
          </Link>
          <Link to={studyPath('exam', courseId)} className="touch-manipulation inline-flex items-center min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-600 px-4 text-sm font-medium text-slate-800 dark:text-slate-100 hover:border-teal-400">
            Προσομοίωση εξέτασης
          </Link>
        </div>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
          {exam.guidance.map((line) => <li key={line}>{line}</li>)}
        </ul>
        <p className="text-xs text-slate-500 dark:text-slate-400">Πηγή: {exam.source}.</p>
      </div>
    </SectionCard>
  )
}
