/**
 * Τα μαθήματα με περιεχόμενο: ένα manifest ανά μάθημα, με τη σειρά που εμφανίζονται στον κατάλογο.
 * Το PSD200 ενεργοποιείται με πλήρες υλικό για την 1η εβδομάδα· οι επόμενες εβδομάδες
 * διατηρούν προς το παρόν το τεκμηριωμένο study-guide outline.
 */
import { psd115 } from './psd115/index.js'
import { psd200 } from './psd200/index.js'

export const COURSES = Object.freeze([psd115, psd200])
