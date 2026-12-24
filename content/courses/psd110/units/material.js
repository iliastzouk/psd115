/**
 * Βοηθοί για το υλικό του PSD110. Οι παρουσιάσεις δεν έχουν αριθμημένες διαφάνειες, αλλά τις ίδιες ενότητες με το βιβλίο·
 * γι' αυτό η πηγή είναι ο αριθμός της ενότητας (π.χ. 5.3).
 */
import { materialFor } from '../../studyMaterial.js'

export { studyWeek } from '../../studyMaterial.js'
export const material = materialFor((source) => `(${source})`)

/** «Παρουσίαση κεφ. 5, 5.3»· χωρίς ενότητα για το κεφ. 12, που δεν την αριθμεί. */
export const pres = (chapter, section) => `Παρουσίαση κεφ. ${chapter}${section ? `, ${section}` : ''}`
export const notes = (section) => `Σημειώσεις κεφ. 1, ${section}`
export const book = (section) => `Rachels κεφ. ${section.split('.')[0]}, ${section}`
export const code = (articles) => `Κώδικας ΣΨΚ, ${/^\d+$/.test(articles) ? 'άρθρο' : 'άρθρα'} ${articles}`
/** Όσα εξήγησε ο διδάσκων στις τηλεσυναντήσεις (απομαγνητοφώνηση με παράφραση, χωρίς ονόματα ή προσωπικές τοποθετήσεις φοιτητών). */
export const live = (n) => `${n}η τηλεσυνάντηση`
export const anag = (pages) => `Αναγνωστοπούλου, σελ. ${pages}`
