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
const publicRoot = path.resolve(root, 'public')
const realPublicRoot = fs.realpathSync(publicRoot)

for (const manifest of COURSES) {
  for (const error of checkCourseContent(manifest)) errors.push(`Manifest (${manifest?.id}): ${error}`)
  if (ids.has(manifest?.id)) errors.push(`Manifests: διπλό course id «${manifest?.id}»`)
  ids.add(manifest?.id)

  for (const doc of (Array.isArray(manifest?.docs) ? manifest.docs : [])) {
    if (typeof doc?.path !== 'string') continue
    const absolute = path.resolve(publicRoot, doc.path)
    const where = `Manifest (${manifest.id}) έγγραφο «${doc.id}»`
    if (!absolute.startsWith(publicRoot + path.sep)) {
      errors.push(`${where}: path εκτός public/`)
      continue
    }
    try {
      const realFile = fs.realpathSync(absolute)
      if (!realFile.startsWith(realPublicRoot + path.sep)) {
        errors.push(`${where}: path μέσω symlink εκτός public/`)
      } else if (!fs.statSync(realFile).isFile()) {
        errors.push(`${where}: δεν είναι αρχείο public/${doc.path}`)
      }
    } catch {
      errors.push(`${where}: δεν υπάρχει public/${doc.path}`)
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
