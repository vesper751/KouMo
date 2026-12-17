import type { ClozePercent, Sentence, Stage, Strictness, WordDiff } from '../../domain/types'
import { plain } from '../library/align'

export const stageIds: readonly Stage[] = [1, 2, 3, 4, 5]
export const stageNames: Record<Stage, string> = {
  1: '摹墨',
  2: '留白',
  3: '引墨',
  4: '译境',
  5: '脱稿',
}
const lexical = /[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu
const common = new Set(
  'a an the is are was were be been being by to in at on of for and or but so from as that this those these it its i me my you your we our they their he his she her have has had would should could'.split(
    ' ',
  ),
)

// Include original offsets for the shadow layer and for locating a hint in the visible text.
export function projection(raw: string, mode: Strictness) {
  let value = ''
  const offsets: number[] = []
  for (let i = 0; i < raw.length; i++) {
    let c = raw[i]!
    if (mode === 'relaxed') {
      if (/\p{P}/u.test(c)) continue
      c = c.toLowerCase()
    }
    if (/\s/.test(c)) {
      if (!value || value.endsWith(' ')) continue
      c = ' '
    }
    value += c
    offsets.push(i)
  }
  return { value, offsets }
}

export function equal(a: string, b: string, mode: Strictness) {
  return projection(a, mode).value.trimEnd() === projection(b, mode).value.trimEnd()
}

export function cloze(marked: string, percent: ClozePercent) {
  const text = plain(marked)
  const ranges: [number, number][] = []
  let offset = 0
  marked.split('**').forEach((part, i) => {
    if (i % 2) ranges.push([offset, offset + part.length])
    offset += part.length
  })
  const words = Array.from(text.matchAll(lexical), (match) => {
    const start = match.index!
    const end = start + match[0].length
    return { text: match[0], start, end, marked: ranges.some(([a, b]) => a < end && start < b) }
  })
  if (!words.length) return [{ text, start: 0, end: text.length, marked: false }]
  const ranks = [...words].sort(
    (a, b) =>
      Number(b.marked) - Number(a.marked) ||
      Number(common.has(a.text.toLowerCase())) - Number(common.has(b.text.toLowerCase())) ||
      b.text.length - a.text.length ||
      a.start - b.start,
  )
  const n = Math.max(ranks.filter((w) => w.marked).length, Math.ceil((words.length * percent) / 100))
  return ranks.slice(0, n).sort((a, b) => a.start - b.start)
}

export function firstLetters(text: string) {
  return text.replace(lexical, (word) => word[0] + word.slice(1).replace(/[\p{L}\p{N}]/gu, '_'))
}
export const wordCount = (text: string) => Array.from(text.matchAll(lexical)).length

export function changedRange(previous: string, next: string) {
  let start = 0
  while (start < previous.length && start < next.length && previous[start] === next[start]) start++
  let end = next.length
  let priorEnd = previous.length
  while (end > start && priorEnd > start && next[end - 1] === previous[priorEnd - 1]) {
    end--
    priorEnd--
  }
  return { start, end }
}

export function scoreEdit(previous: string, next: string, target: string, mode: Strictness) {
  const { start, end } = changedRange(previous, next)
  const attempt = projection(next, mode)
  const expected = projection(target, mode).value
  let mistakes = 0
  let graded = 0
  attempt.offsets.forEach((at, i) => {
    if (at < start || at >= end) return
    if (i === expected.trimEnd().length && attempt.value[i] === ' ') return
    graded++
    if (attempt.value[i] !== expected[i]) mistakes++
  })
  return { typed: end - start, graded, mistakes }
}

// Starting at the first unresolved character, reveal at most the remainder of this word.
export function hintAt(target: string, draft: string, mode: Strictness, depth: number) {
  const expected = projection(target, mode)
  const actual = projection(draft, mode).value
  let i = 0
  while (i < actual.length && i < expected.value.length && actual[i] === expected.value[i]) i++
  const at = expected.offsets[i]
  if (at === undefined) return ''
  const tail = target.slice(at).trimStart().match(/^\S+/)?.[0] ?? ''
  return tail.slice(0, depth)
}

export function tokens(text: string, mode: Strictness) {
  return Array.from(text.matchAll(/\S+/gu), (match) => ({
    raw: match[0],
    key: projection(match[0], mode).value,
    start: match.index!,
  }))
    .filter((t) => t.key)
}

export interface Correction {
  kind: 'replacement' | 'missing' | 'extra'
  word: number
  start: number
  end: number
  actual: string
  expected: string
}

// Keep indices in the original textarea, including line breaks and ignored punctuation.
export function sentenceCorrections(sentence: Sentence, draft: string, mode: Strictness) {
  const written = tokens(draft, mode)
  const issues: Correction[] = []
  let word = 1
  let typed = 0
  for (const diff of gradeDictation([sentence], draft, mode)) {
    if (diff.kind !== 'correct') {
      const start = written[typed]?.start ?? draft.length
      const actual = diff.kind === 'missing' ? '' : diff.actual
      issues.push({
        kind: diff.kind,
        word: diff.kind === 'extra' ? typed + 1 : word,
        start,
        end: start + actual.length,
        actual,
        expected: diff.kind === 'extra' ? '' : diff.expected,
      })
    }
    if (diff.kind !== 'missing') typed++
    if (diff.kind !== 'extra') word++
  }
  return issues
}

export function correctWord(draft: string, issue: Correction) {
  const left = draft.slice(0, issue.start)
  const right = draft.slice(issue.end)
  if (issue.kind === 'extra') {
    const before = right ? left : left.trimEnd()
    return { text: before + right.trimStart(), caret: before.length }
  }
  const prefix = /\S$/.test(left) ? ' ' : ''
  const suffix = /^\S/.test(right) ? ' ' : ''
  const before = left + prefix + issue.expected + suffix
  return { text: before + right, caret: before.length }
}

export function correctionHint(issue: Correction, mode: Strictness, depth: number) {
  if (issue.kind === 'extra') return '多写了「' + issue.actual + '」，请删除'
  const expected = projection(issue.expected, mode)
  const actual = projection(issue.actual, mode)
  let prefix = 0
  while (prefix < expected.value.length && expected.value[prefix] === actual.value[prefix]) prefix++
  const end = expected.offsets[prefix + depth] ?? issue.expected.length
  return '第 ' + issue.word + ' 词 · ' + issue.expected.slice(0, end)
}

// Follow the caret through the manuscript. Exact words can re-anchor a writer
// who skipped a sentence; an inserted word before the next match consumes no prompt.
export function manuscriptCursor(reference: { key: string }[], prefix: string, mode: Strictness) {
  const words = tokens(prefix, mode)
  let index = 0
  for (let i = 0; i < words.length && index < reference.length; i++) {
    const word = words[i]!
    const key = reference[index]!.key
    if (word.key === key) {
      index++
      continue
    }
    const partial = i === words.length - 1 && !/\s$/.test(prefix)
    if (partial && key.startsWith(word.key)) return { index, fragment: word.raw }
    if (words[i + 1]?.key === key) continue
    const anchor = reference.findIndex((t, j) => j > index && t.key === word.key)
    if (anchor >= 0) {
      index = anchor + 1
      continue
    }
    if (partial) return { index, fragment: word.raw }
    index++
  }
  return { index, fragment: '' }
}

type Edit = 'pair' | 'missing' | 'extra'

// Hirschberg alignment retains only two distance rows at a time. Common ends are cheap even for long essays.
function distance(a: string[], b: string[], penalty: number) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i * penalty)
  for (const x of a) {
    const next = [row[0]! + penalty]
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(
        next[j - 1]! + penalty,
        row[j]! + penalty,
        row[j - 1]! + (x === b[j - 1] ? -1 : penalty),
      )
    row = next
  }
  return row
}
function alignWords(a: string[], b: string[], out: Edit[]) {
  let first = 0
  while (first < a.length && first < b.length && a[first] === b[first]) {
    out.push('pair')
    first++
  }
  let right = a.length,
    end = b.length
  while (right > first && end > first && a[right - 1] === b[end - 1]) {
    right--
    end--
  }
  const suffix = a.length - right
  const left = a.slice(first, right),
    given = b.slice(first, end)
  if (!left.length || !given.length) {
    for (let i = 0; i < left.length; i++) out.push('missing')
    for (let i = 0; i < given.length; i++) out.push('extra')
  } else if (left.length === 1 || given.length === 1) {
    const isExtra = left.length === 1
    const long = isExtra ? given : left
    const needle = (isExtra ? left : given)[0]!
    const match = Math.max(0, long.indexOf(needle))
    long.forEach((_, i) => out.push(i === match ? 'pair' : isExtra ? 'extra' : 'missing'))
  } else {
    const mid = Math.floor(left.length / 2)
    // First minimize edits, then maximize exact matches. This preserves a following
    // sentence's matching words when a whole earlier sentence was skipped.
    const penalty = Math.min(left.length, given.length) + 1
    const front = distance(left.slice(0, mid), given, penalty)
    const back = distance(left.slice(mid).reverse(), [...given].reverse(), penalty)
    let best = Infinity,
      cut = 0
    for (let j = 0; j <= given.length; j++) {
      const cost = front[j]! + back[given.length - j]!
      if (cost < best || (cost === best && Math.abs(j - mid) < Math.abs(cut - mid))) {
        best = cost
        cut = j
      }
    }
    alignWords(left.slice(0, mid), given.slice(0, cut), out)
    alignWords(left.slice(mid), given.slice(cut), out)
  }
  for (let i = 0; i < suffix; i++) out.push('pair')
}

export function gradeDictation(sentences: Sentence[], draft: string, mode: Strictness): WordDiff[] {
  const expected = sentences.flatMap((s) =>
    tokens(plain(s.enMarked), mode).map((t) => ({ ...t, sentenceId: s.id })),
  )
  const actual = tokens(draft, mode)
  const edits: Edit[] = []
  alignWords(
    expected.map((t) => t.key),
    actual.map((t) => t.key),
    edits,
  )
  let i = 0,
    j = 0
  return edits.map((edit): WordDiff => {
    if (edit === 'extra') {
      const owner = expected[i - 1]?.sentenceId ?? expected[i]?.sentenceId ?? sentences[0]!.id
      return { kind: 'extra', sentenceId: owner, actual: actual[j++]!.raw }
    }
    const exp = expected[i++]!
    if (edit === 'missing') return { kind: 'missing', sentenceId: exp.sentenceId, expected: exp.raw }
    const typed = actual[j++]!
    return {
      kind: exp.key === typed.key ? 'correct' : 'replacement',
      sentenceId: exp.sentenceId,
      expected: exp.raw,
      actual: typed.raw,
    }
  })
}
