import type { Sentence } from '../../domain/types'

export type Layout = 'columns' | 'alternating'
export const plain = (text: string) => text.replace(/\*\*/g, '')
export const row = (enMarked = '', zh = ''): Sentence => ({ id: crypto.randomUUID(), enMarked, zh })
const hasHan = /\p{Script=Han}/u

// Keep offsets in the marked text so that repeated phrases retain their own emphasis.
export function splitSentences(source: string): string[] {
  // Unwrap hard-wrapped prose; a blank line still separates paragraphs.
  source = source
    .replace(/\r\n?/g, '\n')
    .replace(/\n[ \t]*\n+/g, '\u2029')
    .replace(/\n/g, ' ')
    .replace(/\u2029/g, '\n')
  const result: string[] = []
  let start = 0
  let marked = false
  const push = (end: number) => {
    const fragment = source.slice(start, end).trim()
    if (fragment) result.push(fragment)
    start = end
  }
  for (let i = 0; i < source.length; i++) {
    const ch = source.charAt(i)
    if (source.startsWith('**', i)) {
      marked = !marked
      i++
      continue
    }
    // A marked phrase may itself contain its sentence's closing punctuation.
    if (marked && !/^[.!?。！？]+["'”’」』）)]*\*\*/.test(source.slice(i))) continue
    if (ch === '\n') {
      push(i + 1)
      continue
    }
    if (!/[.!?。！？]/.test(ch)) continue
    if (ch === '.') {
      const prefix = source.slice(start, i + 1)
      if (/\d\.$/.test(prefix) && /\d/.test(source.charAt(i + 1))) continue
      if (/\b(?:Mr|Mrs|Ms|Dr|Prof|St|vs|e\.g|i\.e)\.$/i.test(prefix)) continue
      if (/[a-z]/i.test(source.charAt(i + 1))) continue
      if (/(?:\b[A-Z]\.)+$/.test(prefix) && /^\s+[A-Z][a-z]/.test(source.slice(i + 1))) continue
    }
    while (/[.!?。！？"'”’」』）)]/.test(source.charAt(i + 1))) i++
    if (marked && source.startsWith('**', i + 1)) {
      i += 2
      marked = false
      while (/["'”’」』）)]/.test(source.charAt(i + 1))) i++
    }
    push(i + 1)
  }
  push(source.length)
  return result
}

export function align(en: string, zh: string, layout: Layout): Sentence[] {
  const pair = (left: string[], right: string[]) =>
    Array.from({ length: Math.max(left.length, right.length) }, (_, i) => row(left[i], right[i]))
  if (layout === 'columns') return pair(splitSentences(en), splitSentences(zh))
  const result: Sentence[] = []
  let pending: string[] = []
  for (const line of en
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)) {
    const startsInEnglish = /^[\s*"'“‘(]*[A-Za-z]/.test(line)
    if (
      hasHan.test(line) &&
      !(startsInEnglish && !pending.length && /[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(line))
    ) {
      result.push(...pair(pending, splitSentences(line)))
      pending = []
    } else {
      if (pending.length) result.push(...pair(pending, []))
      pending = splitSentences(line)
    }
  }
  return result.concat(pair(pending, []))
}

export function readTextFile(content: string, filename: string) {
  let body = content.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  let title = filename.replace(/\.[^.]+$/, '')
  if (/\.md$/i.test(filename)) {
    const heading = body.match(/^\s*#\s+([^\n]+)\n?/)
    if (heading) {
      title = heading[1]!.trim()
      body = body.slice(heading[0].length)
    }
    body = body.replace(/^\s{0,3}(?:[-+]|\*)\s+/gm, '')
  }
  const layout: Layout = body.split('\n').some((line) => hasHan.test(line)) ? 'alternating' : 'columns'
  return { body, title, layout }
}

export function splitMarked(text: string, offset: number): [string, string] {
  if (text.slice(offset - 1, offset + 1) === '**') throw new Error('请选择词块标记以外的拆分位置。')
  let left = text.slice(0, offset).trimEnd()
  let right = text.slice(offset).trimStart()
  if ((left.match(/\*\*/g)?.length ?? 0) % 2) {
    if (left.endsWith('**')) {
      left = left.slice(0, -2).trimEnd()
      right = '**' + right
    } else if (right.startsWith('**')) {
      left += '**'
      right = right.slice(2).trimStart()
    } else {
      left += '**'
      right = '**' + right
    }
  }
  return [left, right]
}

export function validateRows(sentences: Sentence[]) {
  if (!sentences.length) throw new Error('请至少添加一组句对。')
  sentences.forEach(({ enMarked }, i) => {
    if (!plain(enMarked).trim())
      throw new Error('第 ' + (i + 1) + ' 组缺少英文，请补写、合并或删除这一组。')
    const spans = enMarked.split('**')
    if (spans.length % 2 === 0 || spans.some((text, index) => index % 2 === 1 && !text.trim())) {
      throw new Error('第 ' + (i + 1) + ' 组的重点词块标记未配对，请检查 **。')
    }
  })
}
