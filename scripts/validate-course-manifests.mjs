/**
 * Γενικός έλεγχος όλων των course manifests.
 * Δεν γνωρίζει IDs, εβδομάδες ή modules συγκεκριμένου μαθήματος.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { COURSES } from '../content/courses/index.js'
import { checkCourseContent, checkCoursesTogether } from '../src/core/content/courseContract.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const errors = []
const ids = new Set()

for (const manifest of COURSES) {
  for (const error of checkCourseContent(manifest)) errors.push(`Manifest (${manifest?.id}): ${error}`)
  if (ids.has(manifest?.id)) errors.push(`Manifests: διπλό course id «${manifest?.id}»`)
  ids.add(manifest?.id)

  for (const doc of manifest?.docs ?? []) {
    if (typeof doc?.path !== 'string') continue
    const absolute = path.resolve(root, 'public', doc.path)
    const publicRoot = path.resolve(root, 'public') + path.sep
    if (!absolute.startsWith(publicRoot)) {
      errors.push(`Manifest (${manifest.id}) έγγραφο «${doc.id}»: path εκτός public/`)
    } else if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) {
      errors.push(`Manifest (${manifest.id}) έγγραφο «${doc.id}»: δεν υπάρχει public/${doc.path}`)
    }
  }
}

for (const error of checkCoursesTogether(COURSES)) errors.push(`Manifests (μαζί): ${error}`)

if (errors.length) {
  console.error(`✗ Έλεγχος manifests: ${errors.length} σφάλμα(τα)\n`)
  for (const error of errors) console.error(`  - ${error}`)
  process.exit(1)
}

console.log(`✓ Manifests έγκυρα: ${COURSES.map((course) => course.id).join(', ')} · paths εγγράφων υπαρκτά`)
