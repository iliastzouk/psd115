/**
 * Πηγές που χρησιμοποιεί σήμερα η εφαρμογή για το PSD115: τα PDF διαφανειών (public/).
 * Μόνο ό,τι υπάρχει ήδη (pptDeckRegistry.pdfPath) — χωρίς ισχυρισμούς για έκδοση ή προέλευση.
 * Άλλο υλικό (transcripts, οδηγός μελέτης, NotebookLM) θα καταγραφεί σε επόμενο phase.
 */
export const sources = [
  { id: 'k1-slides', unit: 'k1', kind: 'slides', path: 'week1/k1-psd115.pdf', provenance: { origin: 'legacy', reviewed: false } },
  { id: 'k2-slides', unit: 'k2', kind: 'slides', path: 'week2/k2-psd115.pdf', provenance: { origin: 'legacy', reviewed: false } },
  { id: 'k3-slides', unit: 'k3', kind: 'slides', path: 'week3/k3-psd115.pdf', provenance: { origin: 'legacy', reviewed: false } },
  { id: 'k4-slides', unit: 'k4', kind: 'slides', path: 'week4/k4-psd115.pdf', provenance: { origin: 'legacy', reviewed: false } },
]
