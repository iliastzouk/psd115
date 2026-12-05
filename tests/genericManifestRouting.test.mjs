/**
 * Structural guards for the generic manifest-backed routes.
 * The PSD115 adapters remain the preferred custom UI; other manifest courses use the fallback.
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')

describe('generic manifest routing', () => {
  const frames = read('src/pages/routing/frames.jsx')
  const unitHome = read('src/components/GenericUnitHome.jsx')
  const topicPage = read('src/components/GenericManifestTopicPage.jsx')
  const unitLayout = read('src/components/GenericUnitLayout.jsx')
  const renderer = read('src/components/GenericTopicLesson.jsx')
  const navigation = read('src/core/routing/navigation.js')

  test('preserves explicit course-specific UI and falls back to generic unit/topic layouts', () => {
    assert.match(frames, /UI_BY_COURSE\[id\.courseId\]/)
    assert.match(frames, /<GenericUnitLayout courseId=\{id\.courseId\} unitId=\{id\.unitId\}/)
    assert.match(frames, /<GenericUnitHome \/>/)
    assert.match(frames, /<GenericManifestTopicPage \/>/)
  })

  test('generic unit home reads canonical topic identities and manifest titles', () => {
    assert.match(unitHome, /unitTopics\(courseId, unitId\)/)
    assert.match(unitHome, /topic\.title \?\? topic\.topicId/)
    assert.match(unitHome, /to=\{topic\.path\}/)
  })

  test('generic topic adapter passes the lesson object and same-course study material', () => {
    assert.match(topicPage, /getTopic\(identity\.courseId, identity\.topicId\)/)
    assert.match(topicPage, /\.\.\.lesson/)
    assert.match(topicPage, /context\.flashcards/)
    assert.match(topicPage, /context\.quizQuestions/)
    assert.match(topicPage, /<GenericTopicLesson/)
  })

  test('generic renderer supports study guide outline data without inventing slide decks or cards', () => {
    assert.match(renderer, /topic\.focusAreas\?\.length/)
    assert.match(renderer, /topic\.keywords\?\.length/)
    assert.match(renderer, /topic\.sourceNote/)
    assert.match(renderer, /topic\.sourcePage/)
    assert.match(renderer, /showFlashcards = true/)
    assert.match(topicPage, /showFlashcards=\{Boolean\(lesson\.flashcards\?\.length\)\}/)
    assert.match(renderer, /slideSectionBody \?/)
  })

  test('manifest flashcard IDs are resolved and passed as renderer references', () => {
    assert.match(topicPage, /const ids = new Set\(lesson\.flashcards \?\? \[\]\)/)
    assert.match(topicPage, /flashcards: \(lesson\.flashcards \?\? \[\]\)\.map\(\(id\) => \(\{ id \}\)\)/)
    assert.match(renderer, /typeof card === 'string' \? card : card\.id/)
  })

  test('unit layout suppresses progress when no study categories exist', () => {
    assert.match(unitLayout, /unitStudyView\?\.categories\?\.length/)
  })

  test('canonical navigation exposes manifest topic titles without changing legacy identity', () => {
    assert.match(navigation, /title: t\.title/)
    assert.match(navigation, /legacySlug: t\.legacySlug/)
    assert.match(navigation, /topicPath\(courseId, t\.id\)/)
  })
})
