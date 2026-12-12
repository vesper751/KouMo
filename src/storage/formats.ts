import { z } from 'zod'
import type { BackupV1, EssayImportV1, Settings } from '../domain/types'
import { validateRows } from '../features/library/align'

const id = z.string().trim().min(1)
const count = z.number().int().nonnegative()
const percent = z.number().min(0).max(100)
const instant = z.iso.datetime({ offset: true })
const stage = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)])
const fields = { enMarked: z.string().trim().min(1), zh: z.string() }
const meta = { title: z.string().trim().min(1), tags: z.array(z.string().trim().min(1)) }
const options = z.object({
  strictness: z.enum(['relaxed', 'strict']),
  clozePercent: z.union([z.literal(30), z.literal(50), z.literal(70)]),
  showWordGuides: z.boolean(),
  showFullTranslation: z.boolean(),
})
export const settingsSchema = options.extend({
  theme: z.enum(['paper', 'night']),
  soundEnabled: z.boolean(),
  autoReadSentence: z.boolean(),
  speechRate: z.number().positive().max(10),
  speechAccent: z.enum(['en-GB', 'en-US']),
})
export const defaults: Settings = {
  theme: 'paper',
  soundEnabled: false,
  autoReadSentence: false,
  speechRate: 1,
  speechAccent: 'en-GB',
  strictness: 'relaxed',
  clozePercent: 50,
  showWordGuides: true,
  showFullTranslation: false,
}

const essay = z.object({
  id,
  revision: count.min(1),
  ...meta,
  sentences: z.array(z.object({ id, ...fields })).min(1),
  createdAt: instant,
  updatedAt: instant,
})
const word = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal(['correct', 'replacement']),
    sentenceId: id,
    expected: z.string(),
    actual: z.string(),
  }),
  z.object({ kind: z.literal('extra'), sentenceId: id, actual: z.string() }),
  z.object({ kind: z.literal('missing'), sentenceId: id, expected: z.string() }),
])
const round = z.object({
  id,
  essayId: id,
  revision: count.min(1),
  stage,
  scope: z.enum(['full', 'weak']),
  options,
  startedAt: instant,
  finishedAt: instant,
  activeMs: count,
  typedCharacters: count,
  accuracyPercent: percent,
  wpm: z.number().nonnegative(),
  sentences: z
    .array(z.object({ sentenceId: id, mistakes: count, hints: count, passed: z.boolean() }))
    .min(1),
  dictation: z.object({ submittedText: z.string(), words: z.array(word) }).optional(),
})
const shared = z.object({
  format: z.literal('koumo-essay'),
  schemaVersion: z.literal(1),
  ...meta,
  tags: meta.tags.default([]),
  sentences: z.array(z.object({ ...fields, zh: fields.zh.default('') })).min(1),
})
const backup = z.object({
  format: z.literal('koumo-backup'),
  schemaVersion: z.literal(1),
  exportedAt: instant,
  essays: z.array(essay),
  rounds: z.array(round),
  settings: settingsSchema,
})

function unique(values: string[]) {
  if (new Set(values).size !== values.length) throw new Error('文件包含重复 ID，请检查导出的数据。')
}

export function decode(text: string): EssayImportV1 | BackupV1 {
  let data: unknown
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('JSON 格式有误，请检查文件内容。')
  }
  const parsed = z.discriminatedUnion('format', [shared, backup]).safeParse(data)
  if (!parsed.success)
    throw new Error(
      '无法读取叩墨 v1 文件，请检查字段 ' + (parsed.error.issues[0]?.path.join('.') || 'format') + '。',
    )
  const value = parsed.data
  if (value.format === 'koumo-essay') {
    validateRows(value.sentences.map((s, i) => ({ ...s, id: String(i) })))
    return value
  }
  unique(value.essays.map((e) => e.id))
  unique(value.rounds.map((r) => r.id))
  const byId = new Map(value.essays.map((e) => [e.id, e]))
  for (const e of value.essays) {
    unique(e.sentences.map((s) => s.id))
    validateRows(e.sentences)
  }
  for (const r of value.rounds) {
    const e = byId.get(r.essayId)
    if (!e || r.revision > e.revision) throw new Error('练习记录引用了不存在的范文或版本。')
    const ids = r.sentences.map((s) => s.sentenceId)
    unique(ids)
    const valid = new Set(e.sentences.map((s) => s.id))
    if (r.revision === e.revision && ids.some((i) => !valid.has(i)))
      throw new Error('练习记录引用了不存在的句子。')
    const attempted = new Set(ids)
    if (r.dictation?.words.some((w) => !attempted.has(w.sentenceId)))
      throw new Error('批改记录的句子归属有误。')
  }
  return value
}

export function downloadJson(filename: string, payload: EssayImportV1 | BackupV1) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = filename.replace(/[\\/:*?"<>|]/g, '_') + '.json'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
