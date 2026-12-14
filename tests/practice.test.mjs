import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'

const server = await createServer({
  configFile: false,
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false },
})
after(() => server.close())
const { cloze, equal, gradeDictation, hintAt, manuscriptCursor, scoreEdit, tokens } =
  await server.ssrLoadModule('/src/features/practice/engine.ts')
const { progressOf } = await server.ssrLoadModule('/src/features/library/progress.ts')
const { sentenceCorrections, correctWord, correctionHint } =
  await server.ssrLoadModule('/src/features/practice/engine.ts')
const sentences = ['We write.', "Don\'t rush!", 'Ink dries.'].map((enMarked, i) => ({
  id: String(i),
  enMarked,
  zh: '',
}))

test('a skipped sentence retains its ID when the next sentence has both a typo and an extra word', () => {
  const result = gradeDictation(sentences, 'We write. Ink dry. extra', 'strict')
  assert.deepEqual(
    result.map((w) => [w.kind, w.sentenceId]),
    [
      ['correct', '0'],
      ['correct', '0'],
      ['missing', '1'],
      ['missing', '1'],
      ['correct', '2'],
      ['replacement', '2'],
      ['extra', '2'],
    ],
  )
  assert.equal(result.at(-2).actual, 'dry.')
  assert.equal(result.at(-2).expected, 'dries.')
})

test('empty and case/punctuation-only variants use the selected scoring mode', () => {
  assert(gradeDictation(sentences, '', 'strict').every((w) => w.kind === 'missing'))
  const loose = gradeDictation(sentences, 'we write dont rush ink dries', 'relaxed')
  assert.equal(loose.length, 6)
  assert(loose.every((w) => w.kind === 'correct'))
  assert(!equal("Don't rush!", 'dont rush', 'strict'))
})

test('dictation help follows the writer into the next recognizable sentence after an omission', () => {
  const ref = sentences.flatMap((s) => tokens(s.enMarked, 'relaxed'))
  assert.deepEqual(manuscriptCursor(ref, 'We write. Ink d', 'relaxed'), { index: 5, fragment: 'd' })
})

test('cloze retains the marked occurrence of repeated words and the entire phrase', () => {
  const blanks = cloze('I read and **read the room**.', 30)
  assert.deepEqual(
    blanks.map((b) => b.text),
    ['read', 'the', 'room'],
  )
  assert.equal(blanks[0].start, 11)
  assert.equal(cloze('One two three four five six seven eight nine ten.', 70).length, 7)
})

test('successive hints reveal the unresolved word and a deletion does not count as another mistake', () => {
  assert.equal(hintAt('Ink dries.', 'Ink d', 'relaxed', 1), 'r')
  assert.equal(hintAt('Ink dries.', 'Ink d', 'relaxed', 2), 'ri')
  assert.equal(scoreEdit('In', 'Inx', 'Ink', 'strict').mistakes, 1)
  assert.equal(scoreEdit('Inx', 'In', 'Ink', 'strict').mistakes, 0)
})

test('saved dictation attempts appear in progress even before they pass', () => {
  const essay = { id: 'essay', revision: 1, sentences }
  const failed = {
    essayId: essay.id,
    revision: 1,
    stage: 5,
    scope: 'full',
    finishedAt: '2026-12-12T12:00:00.000Z',
    accuracyPercent: 50,
    sentences: sentences.map((s, i) => ({ sentenceId: s.id, passed: i === 0 })),
  }
  const retry = {
    ...failed,
    scope: 'weak',
    accuracyPercent: 100,
    sentences: failed.sentences.slice(1).map((s) => ({ ...s, passed: true })),
  }
  const progress = progressOf(essay, [failed, retry])
  assert.deepEqual(progress.attemptedStages, [5])
  assert.equal(progress.dictationAccuracy, 50)
  assert.equal(progress.lastPracticedAt, failed.finishedAt)
  assert.deepEqual(progress.passedStages, [])
  const passed = {
    ...failed,
    accuracyPercent: 100,
    sentences: failed.sentences.map((s) => ({ ...s, passed: true })),
  }
  assert.deepEqual(progressOf(essay, [failed, retry, passed]).passedStages, [5])
})

test('first-letter review identifies and repairs errors without shifting the matching words', () => {
  const sentence = { id: 's', enMarked: 'We **write** in blue ink.' }
  let draft = 'We  writf\nblue ink. extra'
  const issues = sentenceCorrections(sentence, draft, 'relaxed')
  assert.deepEqual(issues.map(i => i.kind), ['replacement', 'missing', 'extra'])
  assert.equal(draft.slice(issues[0].start, issues[0].end), 'writf')
  assert.equal(correctionHint(issues[0], 'relaxed', 1), '第 2 词 · write')
  assert.match(correctionHint(issues[2], 'relaxed', 1), /多写.*extra/)
  for (const issue of issues.reverse()) draft = correctWord(draft, issue).text
  assert(equal(draft, sentence.enMarked.replaceAll('**', ''), 'relaxed'))
})

test('first-letter review handles repeated words, trailing omissions, case and punctuation', () => {
  const sentence = { id: 's', enMarked: "Don't rush!" }
  assert.deepEqual(sentenceCorrections(sentence, 'dont rush', 'relaxed'), [])
  assert.equal(sentenceCorrections(sentence, 'dont rush', 'strict').length, 2)
  const missing = sentenceCorrections(sentence, "Don't", 'strict')[0]
  assert.equal(correctWord("Don't", missing).text, "Don't rush!")
  const repeated = "Don't rush! rush!"
  const extra = sentenceCorrections(sentence, repeated, 'strict')[0]
  assert.equal(correctWord(repeated, extra).text, "Don't rush!")
})
