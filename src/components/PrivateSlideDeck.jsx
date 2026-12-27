import { useEffect, useMemo, useRef, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerSrc

function PdfPage({ pdfDocument, pageNumber }) {
  const frameRef = useRef(null)
  const canvasRef = useRef(null)
  const [frameWidth, setFrameWidth] = useState(0)
  const [renderError, setRenderError] = useState('')

  useEffect(() => {
    const element = frameRef.current
    if (!element) return undefined

    const updateWidth = () => {
      const nextWidth = Math.floor(element.clientWidth)
      if (nextWidth > 0) setFrameWidth(nextWidth)
    }

    updateWidth()
    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(updateWidth)
      : null
    observer?.observe(element)
    window.addEventListener('resize', updateWidth)

    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', updateWidth)
    }
  }, [])

  useEffect(() => {
    if (!frameWidth) return undefined

    let cancelled = false
    let renderTask = null
    setRenderError('')

    const renderPage = async () => {
      try {
        const page = await pdfDocument.getPage(pageNumber)
        if (cancelled) return

        const baseViewport = page.getViewport({ scale: 1 })
        const scale = Math.max(0.5, Math.min(frameWidth / baseViewport.width, 2))
        const viewport = page.getViewport({ scale })
        const outputScale = Math.min(window.devicePixelRatio || 1, 2)
        const canvas = canvasRef.current
        if (!canvas) return

        const context = canvas.getContext('2d', { alpha: false })
        if (!context) throw new Error('Δεν ήταν δυνατή η δημιουργία καμβά για τη διαφάνεια.')

        canvas.width = Math.ceil(viewport.width * outputScale)
        canvas.height = Math.ceil(viewport.height * outputScale)
        canvas.style.width = '100%'
        canvas.style.height = 'auto'

        renderTask = page.render({
          canvasContext: context,
          viewport,
          transform: outputScale === 1 ? null : [outputScale, 0, 0, outputScale, 0, 0],
          background: 'rgb(255, 255, 255)',
        })
        await renderTask.promise
      } catch (error) {
        if (!cancelled && error?.name !== 'RenderingCancelledException') {
          setRenderError(error?.message || 'Δεν ήταν δυνατή η απόδοση της διαφάνειας.')
        }
      }
    }

    renderPage()
    return () => {
      cancelled = true
      renderTask?.cancel()
    }
  }, [pdfDocument, pageNumber, frameWidth])

  return (
    <div ref={frameRef} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white overflow-hidden">
      {renderError ? (
        <p role="alert" className="p-4 text-sm text-red-700 dark:text-red-300">{renderError}</p>
      ) : (
        <canvas
          ref={canvasRef}
          aria-label={`Προβολή PDF σελίδας ${pageNumber}`}
          className="block h-auto w-full"
        />
      )}
    </div>
  )
}

async function pdfPageCount(file) {
  const task = pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  try {
    return (await task.promise).numPages
  } catch {
    throw new Error('Το αρχείο δεν ανοίγει ως PDF. Δοκίμασε να το κατεβάσεις ξανά.')
  } finally {
    task.destroy()
  }
}

/** Το όριο του Vercel για το σώμα ενός αιτήματος είναι 4,5 MB· λίγο κάτω, για να μην κοπεί στη μέση. */
const MAX_UPLOAD_BYTES = 4.4 * 1024 * 1024

const wrongPages = (found, expected) => `Το PDF έχει ${found} σελίδες αντί για ${expected}. Διάλεξε το σωστό αρχείο.`

/** Προβολή των διαφανειών ενός θέματος ή μιας εβδομάδας από το ιδιωτικό PDF του deck (`cfg.privateDeck`). */
function PrivateSlideDeck({ cfg, slideNumbers }) {
  const { key: deckKey, totalPages, courseLabel, fileHint } = cfg.privateDeck
  const slideUrl = `/api/psd200-slide?deck=${deckKey}`
  const slides = useMemo(
    () => (Array.isArray(slideNumbers) ? slideNumbers.filter((n) => Number.isInteger(n) && n >= 1 && n <= cfg.totalSlides) : []),
    [slideNumbers, cfg.totalSlides],
  )
  const [index, setIndex] = useState(0)
  const [available, setAvailable] = useState(false)
  const [checking, setChecking] = useState(true)
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [pdfDocument, setPdfDocument] = useState(null)
  const [pdfLoading, setPdfLoading] = useState(false)
  const [pdfError, setPdfError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const current = slides[index] ?? slides[0] ?? 1

  useEffect(() => {
    setIndex(0)
  }, [slides.join(',')])

  useEffect(() => {
    let cancelled = false
    fetch(slideUrl, { method: 'HEAD', credentials: 'same-origin', cache: 'no-store' })
      .then((response) => {
        if (!cancelled) {
          setAvailable(response.ok)
          setChecking(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAvailable(false)
          setChecking(false)
        }
      })
    return () => { cancelled = true }
  }, [slideUrl])

  useEffect(() => {
    if (!available) return undefined
    let cancelled = false
    let loadingTask = null
    setPdfLoading(true)
    setPdfError('')
    setPdfDocument(null)

    const loadPdf = async () => {
      try {
        const response = await fetch(slideUrl, {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
        })
        if (!response.ok) {
          throw new Error(response.status === 401 || response.status === 403
            ? 'Η σύνδεση έληξε. Συνδέσου ξανά με τον εξουσιοδοτημένο λογαριασμό.'
            : 'Δεν ήταν δυνατή η λήψη του ιδιωτικού PDF.')
        }
        const data = new Uint8Array(await response.arrayBuffer())
        if (cancelled) return
        loadingTask = pdfjsLib.getDocument({ data })
        const document = await loadingTask.promise
        if (cancelled) {
          await document.destroy()
          return
        }
        if (document.numPages !== totalPages) {
          // Λάθος αρχείο στον ιδιωτικό χώρο: ξαναδείχνει τη φόρμα, ώστε να αντικατασταθεί.
          setError(wrongPages(document.numPages, totalPages))
          setAvailable(false)
          return
        }
        setPdfDocument(document)
      } catch (loadError) {
        if (!cancelled) setPdfError(loadError?.message || 'Παρουσιάστηκε σφάλμα κατά τη φόρτωση του PDF.')
      } finally {
        if (!cancelled) setPdfLoading(false)
      }
    }

    loadPdf()
    return () => {
      cancelled = true
      loadingTask?.destroy()
    }
  }, [available, reloadKey, slideUrl, totalPages])

  const upload = async () => {
    if (!file) return
    setUploading(true)
    setError('')
    try {
      if (file.size > MAX_UPLOAD_BYTES) throw new Error(`Το αρχείο είναι ${(file.size / 1024 / 1024).toFixed(1)} MB. Χωρούν ως 4,4 MB: χρειάζεται πρώτα συμπίεση.`)
      const pages = await pdfPageCount(file)
      if (pages !== totalPages) throw new Error(wrongPages(pages, totalPages))
      const response = await fetch(`/api/psd200-upload?deck=${deckKey}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/pdf' },
        body: file,
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || !data.ok) throw new Error(data.error || 'Η αποστολή του PDF απέτυχε.')
      setAvailable(true)
      setFile(null)
    } catch (uploadError) {
      setError(uploadError.message || 'Η αποστολή του PDF απέτυχε.')
    } finally {
      setUploading(false)
    }
  }

  if (!slides.length) return null

  if (checking) {
    return <section className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 text-sm text-slate-500">Έλεγχος ιδιωτικού αρχείου διαφανειών…</section>
  }

  if (!available) {
    return (
      <section aria-label={cfg.ariaLabel} className="rounded-xl border border-dashed border-teal-300 dark:border-teal-800 bg-teal-50/60 dark:bg-teal-950/20 p-4 sm:p-5 space-y-3">
        <h2 className="font-semibold text-slate-900 dark:text-white">{cfg.headerTitle}</h2>
        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          Το ιδιωτικό PDF δεν έχει αποθηκευτεί ακόμη. Επίλεξε μία φορά από τη συσκευή σου: {fileHint} ({totalPages} σελίδες). Θα αποθηκευτεί σε ιδιωτικό χώρο και θα είναι προσβάσιμο μόνο μετά από σύνδεση με τον εξουσιοδοτημένο λογαριασμό.
        </p>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
          Αρχείο PDF
          <input
            type="file"
            accept="application/pdf,.pdf"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            className="mt-2 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-teal-700 file:px-3 file:py-2 file:text-white"
          />
        </label>
        {file && <p className="text-xs text-slate-600 dark:text-slate-300">{file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB</p>}
        {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <button type="button" onClick={upload} disabled={!file || uploading} className="rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
          {uploading ? 'Αποθήκευση σε ιδιωτικό χώρο…' : 'Αποθήκευση ιδιωτικού PDF'}
        </button>
        <p className="text-xs text-slate-500 dark:text-slate-400">Μέγιστο μέγεθος: 4,4 MB. Το αρχείο δεν αποθηκεύεται στο δημόσιο repository ή στον δημόσιο φάκελο της εφαρμογής.</p>
      </section>
    )
  }

  if (pdfLoading) {
    return <section className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 text-sm text-slate-600 dark:text-slate-300">Φόρτωση ιδιωτικών διαφανειών…</section>
  }

  if (pdfError || !pdfDocument) {
    return (
      <section role="alert" aria-label={`Σφάλμα φόρτωσης διαφανειών ${courseLabel}`} className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20 p-4 space-y-3">
        <p className="text-sm text-amber-950 dark:text-amber-100">{pdfError || 'Το PDF δεν είναι διαθέσιμο.'}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setReloadKey((value) => value + 1)} className="rounded-lg border border-amber-300 px-3 py-2 text-sm font-medium">Δοκιμή ξανά</button>
          <a href={slideUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-medium text-white">Άνοιγμα πλήρους PDF</a>
        </div>
      </section>
    )
  }

  return (
    <section aria-label={cfg.ariaLabel} className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900/50 shadow-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200/80 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/80">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{cfg.headerTitle}</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Διαφάνεια {current} / {cfg.totalSlides} · {index + 1} / {slides.length} για αυτή τη σελίδα
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0} className="touch-manipulation min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-xs font-medium disabled:opacity-40">Προηγ.</button>
          <button type="button" onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))} disabled={index >= slides.length - 1} className="touch-manipulation min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-xs font-medium disabled:opacity-40">Επόμ.</button>
          <a href={`${slideUrl}#page=${cfg.deckToPdfPage(current)}`} target="_blank" rel="noopener noreferrer" className="touch-manipulation min-h-[44px] inline-flex items-center rounded-lg bg-teal-700 px-3 py-2 text-xs font-medium text-white">Άνοιγμα PDF</a>
        </div>
      </div>
      <div className="bg-slate-100 dark:bg-slate-950 p-2 sm:p-3">
        <PdfPage pdfDocument={pdfDocument} pageNumber={cfg.deckToPdfPage(current)} />
      </div>
      {slides.length > 1 ? (
        <div className="flex flex-wrap gap-1.5 px-3 py-3" role="group" aria-label="Επιλογή διαφάνειας">
          {slides.map((number, i) => (
            <button
              key={number}
              type="button"
              onClick={() => setIndex(i)}
              aria-current={i === index ? 'page' : undefined}
              aria-label={`Μετάβαση στη διαφάνεια ${number}`}
              className={`touch-manipulation min-w-10 min-h-10 rounded-md px-2 py-1 text-xs font-medium ${i === index ? 'bg-teal-700 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}`}
            >
              {number}
            </button>
          ))}
        </div>
      ) : null}
      <p className="border-t border-slate-200/70 dark:border-slate-700/80 px-4 py-3 text-[10px] leading-snug text-slate-500 dark:text-slate-400">
        Η διαφάνεια αποδίδεται μέσα στην εφαρμογή από το ιδιωτικό PDF. Το πλήρες αρχείο ανοίγει ξεχωριστά μόνο κατόπιν επιλογής.
      </p>
    </section>
  )
}

export default PrivateSlideDeck
