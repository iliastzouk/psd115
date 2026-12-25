import { PSD110_DECKS } from './psd110/slides.js'
import { PPT_DECK_REGISTRY as PSD115_DECKS } from './psd115/pptDeckRegistry.js'
import { PSD125_DECKS } from './psd125/slides.js'
import { PSD210_DECKS } from './psd210/slides.js'
import { PSD215_DECKS } from './psd215/slides.js'

/**
 * Κοινό registry προβολής διαφανειών.
 * Κάθε μάθημα κρατά το δικό του deck configuration· ο renderer καταναλώνει μόνο αυτό το ενιαίο registry.
 * `privateDeck`: το PDF έρχεται μόνο από ιδιωτικό χώρο μετά από σύνδεση (κλειδί του src/server/privateDecks.js).
 */
export const PPT_DECK_REGISTRY = {
  ...PSD115_DECKS,
  ...PSD110_DECKS,
  ...PSD215_DECKS,
  ...PSD210_DECKS,
  ...PSD125_DECKS,
  psd200Week1: {
    bodies: {},
    totalSlides: 41,
    deckToPdfPage: (n) => n,
    headerTitle: 'Διαφάνειες 1ης εβδομάδας · PSD200',
    ariaLabel: 'Ιδιωτικές διαφάνειες PSD200',
    privateDeck: { key: 'psd200-w01', totalPages: 41, courseLabel: 'PSD200', fileHint: 'το tagged PDF της 1ης εβδομάδας' },
  },
}
