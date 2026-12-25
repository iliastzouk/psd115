/**
 * Τα μαθήματα με περιεχόμενο: ένα manifest ανά μάθημα, με τη σειρά που εμφανίζονται στον κατάλογο.
 * Πόσο πλήρες είναι κάθε μάθημα το δηλώνει το ίδιο (manifest `exam.units[…].material` και `lesson.sourceNote`).
 */
import { cybersec } from './cybersec/index.js'
import { psd110 } from './psd110/index.js'
import { psd115 } from './psd115/index.js'
import { psd125 } from './psd125/index.js'
import { psd200 } from './psd200/index.js'
import { psd210 } from './psd210/index.js'
import { psd215 } from './psd215/index.js'

export const COURSES = Object.freeze([psd115, psd200, psd110, psd215, psd210, psd125, cybersec])
