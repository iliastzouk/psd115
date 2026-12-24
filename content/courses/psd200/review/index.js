/**
 * PSD200 — σελίδες επανάληψης, ανά topic id. Ο τίτλος και η εβδομάδα τους δηλώνονται στο topics.js.
 * Κάθε εβδομάδα εντός ύλης κλείνει με μία, και η 12η έχει στο τέλος και τη συνολική.
 */
import { review1 } from './w01.js'
import { review2 } from './w02.js'
import { review4 } from './w04.js'
import { review5 } from './w05.js'
import { review6 } from './w06.js'
import { review7 } from './w07.js'
import { review8 } from './w08.js'
import { review9 } from './w09.js'
import { review10 } from './w10.js'
import { review11 } from './w11.js'
import { review12 } from './w12.js'
import { totalReview } from './total.js'

export const reviews = Object.freeze({
  'week-1-review': review1,
  'week-2-review': review2,
  'week-4-review': review4,
  'week-5-review': review5,
  'week-6-review': review6,
  'week-7-review': review7,
  'week-8-review': review8,
  'week-9-review': review9,
  'week-10-review': review10,
  'week-11-review': review11,
  'week-12-review': review12,
  'total-review': totalReview,
})
