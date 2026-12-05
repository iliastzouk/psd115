import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { PPT_DECK_REGISTRY } from '../../content/courses/slideDeckRegistry.js'
import Psd200AccessGate from './Psd200AccessGate.jsx'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerSrc

function withBaseUrl(relPath) {
  const base = import.meta.env.BASE_URL || '/'
  return `${base.replace(/\/?$/, '/')}${relPath.replace(/^\//, '')}`
}

/** @param {'week1' | 'week2' | 'week3' | 'week4'} deckId */
function PptSlideDeckContent({ slideNumbers, routeKey, deckId = 'week1' }) {
  const cfg = PPT_DECK_REGISTRY[deckId] ?? PPT_DECK_REGISTRY.week1

  const pdfUrlForDeckSlide = useCallback(
    (deckSlide) => {
      const pdfPage = cfg.deckToPdfPage(deckSlide)
      return withBaseUrl(`${cfg.pdfPath}#page=${pdfPage}`)
    },
    [cfg],
  )

  const pngUrlForDeckSlide = useCallback(
    (deckSlide) => {
      const fileIndex = cfg.deckToPdfPage(deckSlide)
      return withBaseUrl(`${cfg.slidesDir}/slide-${String(fileIndex).padStart(2, '0')}.png`)
    },
    [cfg],
  )

  const nums = useMemo(
    () =>
      Array.isArray(slideNumbers)
        ? slideNumbers.filter((n) => n >= 1 && n <= cfg.totalSlides)
        : [],
    [slideNumbers, cfg.totalSlides],
  )
  const [idx, setIdx] = useState(0)
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    setIdx(0)
  }, [routeKey, nums.join(',')])

  const at = nums[idx] ?? nums[0]
  const body = at != null ? cfg.bodies[at] : ''
  const hasMany = nums.length > 1

  useEffect(() => {
    setImgFailed(false)
  }, [at])

  const goPrev = useCallback(() => setIdx((i) => Math.max(0, i - 1)), [])
  const goNext = useCallback(() => setIdx((i) => Math.min(nums.length - 1, i + 1)), [nums.length])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') goPrev()
      if (e.key === 'ArrowRight') goNext()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [goPrev, goNext])

  if (!nums.length || at == null) return null

  if (cfg.assetsAvailable === false) {
    return (
      <section aria-label={cfg.ariaLabel} className="rounded-xl border border-dashed border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/20 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{cfg.headerTitle}</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          Η αντιστοίχιση των {cfg.totalSlides} διαφανειών έχει καταχωριστεί. Τα αρχεία PDF και εικόνων δεν έχουν δημοσιευθεί ακόμη, εν αναμονή επιβεβαίωσης δικαιωμάτων διάθεσης.
        </p>
      </section>
    )
  }

  const pdfPage = cfg.deckToPdfPage(at)
  const alt = `Διαφάνεια ${at} από ${cfg.totalSlides} (${cfg.codeLabel})`

  return (
    <section aria-label={cfg.ariaLabel} className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900/50 shadow-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200/80 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/80">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{cfg.headerTitle}</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Διαφάνεια {at} / {cfg.totalSlides} · PDF σελ. {pdfPage}
            {hasMany ? ` · ${idx + 1} / ${nums.length} για αυτή την ενότητα` : null}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasMany && (
            <>
              <button
                type="button"
                onClick={goPrev}
                disabled={idx === 0}
                className="touch-manipulation rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-xs font-medium min-h-[44px] sm:min-h-0 disabled:opacity-40 disabled:pointer-events-none hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Προηγ.
              </button>
              <button
                type="button"
                onClick={goNext}
                disabled={idx >= nums.length - 1}
                className="touch-manipulation rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-xs font-medium min-h-[44px] sm:min-h-0 disabled:opacity-40 disabled:pointer-events-none hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Επόμ.
              </button>
            </>
          )}
          <a
            href={pdfUrlForDeckSlide(at)}
            target="_blank"
            rel="noopener noreferrer"
            className="touch-manipulation rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-700 dark:hover:bg-teal-600 text-white px-3 py-2 text-xs font-medium min-h-[44px] sm:min-h-0 inline-flex items-center"
          >
            Άνοιγμα PDF
          </a>
        </div>
      </div>
      <div className="px-3 sm:px-4 py-3 sm:py-4 bg-slate-100/60 dark:bg-slate-950/40">
        {!imgFailed ? (
          <figure className="m-0 rounded-lg overflow-hidden border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-inner">
            <img
              src={pngUrlForDeckSlide(at)}
              alt={alt}
              width={1280}
              height={720}
              className="w-full h-auto max-h-[min(70vh,28rem)] object-contain object-center mx-auto block"
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
            />
          </figure>
        ) : (
          <div className="rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50/80 dark:bg-amber-950/20 px-4 py-3">
            <p className="text-xs font-medium text-amber-900 dark:text-amber-200 mb-2">
              Δεν φορτώθηκε η εικόνα διαφάνειας. Εκτελέστε `{cfg.buildImagesHint}` ή ανοίξτε το PDF.
            </p>
            {body ? (
              <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">{body}</p>
            ) : null}
          </div>
        )}
      </div>
      {hasMany && nums.length <= 8 && (
        <div className="flex flex-wrap gap-1.5 px-4 pb-3" role="tablist" aria-label="Επιλογή διαφάνειας">
          {nums.map((n, i) => (
            <button
              key={n}
              type="button"
              role="tab"
              aria-selected={i === idx}
              onClick={() => setIdx(i)}
              className={`touch-manipulation min-w-[2.25rem] rounded-md px-2 py-1 text-xs font-medium transition ${
                i === idx
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      )}
      <p className="text-[10px] leading-snug text-slate-500 dark:text-slate-400 px-4 pb-3 pt-0 border-t border-slate-200/70 dark:border-slate-700/80 mt-1">
        Οι διαφάνειες PowerPoint της διάλεξης αποτελούν πνευματική ιδιοκτησία του Ευρωπαϊκού Πανεπιστημίου Κύπρου.
      </p>
    </section>
  )
}


function Psd200PdfPage({ pdfDocument, pageNumber }) {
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

function Psd200PrivateSlideDeck({ slideNumbers }) {
  const slides = useMemo(
    () => (Array.isArray(slideNumbers) ? slideNumbers.filter((n) => Number.isInteger(n) && n >= 1 && n <= 41) : []),
    [slideNumbers],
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
    fetch('/api/psd200-slide', { method: 'HEAD', credentials: 'same-origin', cache: 'no-store' })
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
  }, [])

  useEffect(() => {
    if (!available) return undefined
    let cancelled = false
    let loadingTask = null
    setPdfLoading(true)
    setPdfError('')
    setPdfDocument(null)

    const loadPdf = async () => {
      try {
        const response = await fetch('/api/psd200-slide', {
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
        if (document.numPages !== 41) {
          throw new Error(`Το PDF περιέχει ${document.numPages} σελίδες αντί για τις 41 που έχουν αντιστοιχιστεί στην εβδομάδα 1.`)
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
  }, [available, reloadKey])

  const upload = async () => {
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const response = await fetch('/api/psd200-upload', {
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
      <section aria-label="Ιδιωτικές διαφάνειες PSD200" className="rounded-xl border border-dashed border-teal-300 dark:border-teal-800 bg-teal-50/60 dark:bg-teal-950/20 p-4 sm:p-5 space-y-3">
        <h2 className="font-semibold text-slate-900 dark:text-white">Διαφάνειες 1ης εβδομάδας · PSD200</h2>
        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          Το ιδιωτικό PDF δεν έχει αποθηκευτεί ακόμη. Επίλεξε το tagged PDF της 1ης εβδομάδας από τη συσκευή σου μία φορά. Θα αποθηκευτεί σε ιδιωτικό χώρο και θα είναι προσβάσιμο μόνο μετά από σύνδεση με τον εξουσιοδοτημένο λογαριασμό.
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
        <p className="text-xs text-slate-500 dark:text-slate-400">Μέγιστο μέγεθος: 8 MB. Το αρχείο δεν αποθηκεύεται στο δημόσιο repository ή στον δημόσιο φάκελο της εφαρμογής.</p>
      </section>
    )
  }

  if (pdfLoading) {
    return <section className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 text-sm text-slate-600 dark:text-slate-300">Φόρτωση ιδιωτικών διαφανειών…</section>
  }

  if (pdfError || !pdfDocument) {
    return (
      <section role="alert" aria-label="Σφάλμα φόρτωσης διαφανειών PSD200" className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20 p-4 space-y-3">
        <p className="text-sm text-amber-950 dark:text-amber-100">{pdfError || 'Το PDF δεν είναι διαθέσιμο.'}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setReloadKey((value) => value + 1)} className="rounded-lg border border-amber-300 px-3 py-2 text-sm font-medium">Δοκιμή ξανά</button>
          <a href="/api/psd200-slide" target="_blank" rel="noopener noreferrer" className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-medium text-white">Άνοιγμα πλήρους PDF</a>
        </div>
      </section>
    )
  }

  return (
    <section aria-label="Ιδιωτικές διαφάνειες PSD200" className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900/50 shadow-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200/80 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/80">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Διαφάνειες 1ης εβδομάδας · PSD200</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Διαφάνεια {current} / {pdfDocument.numPages} · {index + 1} / {slides.length} για αυτή τη θεματική
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0} className="touch-manipulation min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-xs font-medium disabled:opacity-40">Προηγ.</button>
          <button type="button" onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))} disabled={index >= slides.length - 1} className="touch-manipulation min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-2 text-xs font-medium disabled:opacity-40">Επόμ.</button>
          <a href={`/api/psd200-slide#page=${current}`} target="_blank" rel="noopener noreferrer" className="touch-manipulation min-h-[44px] inline-flex items-center rounded-lg bg-teal-700 px-3 py-2 text-xs font-medium text-white">Άνοιγμα PDF</a>
        </div>
      </div>
      <div className="bg-slate-100 dark:bg-slate-950 p-2 sm:p-3">
        <Psd200PdfPage pdfDocument={pdfDocument} pageNumber={current} />
      </div>
      {slides.length > 1 ? (
        <div className="flex flex-wrap gap-1.5 px-3 py-3" role="group" aria-label="Επιλογή διαφάνειας θεματικής">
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

export default function PptSlideDeck(props) {
  if (props.deckId === 'psd200Week1') {
    return <Psd200AccessGate><Psd200PrivateSlideDeck slideNumbers={props.slideNumbers} /></Psd200AccessGate>
  }
  return <PptSlideDeckContent {...props} />
}
