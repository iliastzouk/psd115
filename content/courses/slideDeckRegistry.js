import { PPT_DECK_REGISTRY as PSD115_DECKS } from './psd115/pptDeckRegistry.js'

/**
 * Κοινό registry προβολής διαφανειών.
 * Κάθε μάθημα κρατά το δικό του deck configuration· ο renderer καταναλώνει μόνο αυτό το ενιαίο registry.
 */
export const PPT_DECK_REGISTRY = {
  ...PSD115_DECKS,
  psd200Week1: {
    bodies: {},
    totalSlides: 41,
    deckToPdfPage: (n) => n,
    pdfPath: 'psd200/week1/psd200-w01.pdf',
    slidesDir: 'psd200/week1/slides',
    headerTitle: 'Διαφάνειες εβδομάδας 1 · PSD200',
    ariaLabel: 'Διαφάνειες διάλεξης PSD200 εβδομάδας 1',
    codeLabel: 'PSD200 · Εβδομάδα 1',
    buildImagesHint: 'npm run build:psd200-w01-images',
    assetsAvailable: false,
  },
}
