/**
 * Τα μαθήματα με περιεχόμενο (Φάση 6d-α): ένα manifest ανά μάθημα, με τη σειρά που εμφανίζονται στον κατάλογο.
 * ΜΟΝΟ πραγματικά μαθήματα· το συνθετικό demo-chapters ζει στο tests/fixtures/courses/ και δεν μπαίνει εδώ.
 */
import { psd115 } from './psd115/index.js'
import { psd200 } from './psd200/index.js'

export const COURSES = Object.freeze([psd115, psd200])
