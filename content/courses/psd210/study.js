/** PSD210 — study dataset: ό,τι γράφουν οι εβδομάδες (units/), χωρίς δεύτερο αντίγραφο. */
import { courseStudy } from '../studyMaterial.js'
import { course } from './course.js'
import { weeks } from './units/index.js'

export const study = courseStudy(course, weeks)
