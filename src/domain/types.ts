export type Stage = 1 | 2 | 3 | 4 | 5
export type Theme = 'paper' | 'night'
export type Strictness = 'relaxed' | 'strict'
export type ClozePercent = 30 | 50 | 70
export type Instant = string // ISO 8601 UTC

export interface Sentence {
  id: string
  enMarked: string // 原文保留 **重点词块**，校验与朗读使用去标记文本
  zh: string       // 允许空字符串
}

export interface Essay {
  id: string
  revision: number // 正文或译文变更时递增
  title: string
  tags: string[]
  sentences: Sentence[]
  createdAt: Instant
  updatedAt: Instant
}

export interface PracticeOptions {
  strictness: Strictness
  clozePercent: ClozePercent
  showWordGuides: boolean
  showFullTranslation: boolean
}

export interface Settings extends PracticeOptions {
  theme: Theme
  soundEnabled: boolean
  speechAccent: 'en-GB' | 'en-US'
  speechRate: number
  autoReadSentence: boolean
}

// 全篇对齐后，多词归入相邻句；每项保留归属以支持重练。
export type WordDiff = { sentenceId: string } & (
  | { kind: 'correct' | 'replacement'; expected: string; actual: string }
  | { kind: 'missing'; expected: string }
  | { kind: 'extra'; actual: string }
)

export interface SentenceResult {
  sentenceId: string
  mistakes: number
  hints: number
  passed: boolean
}

export interface PracticeRound {
  id: string
  essayId: string
  revision: number
  stage: Stage
  scope: 'full' | 'weak'
  options: PracticeOptions
  startedAt: Instant
  finishedAt: Instant
  activeMs: number
  typedCharacters: number
  accuracyPercent: number
  wpm: number
  sentences: SentenceResult[]
  dictation?: { submittedText: string; words: WordDiff[] }
}

// 文库卡片的派生视图，由当前正文版本与已完成轮次计算。
export interface EssayProgress {
  attemptedStages: Stage[]
  dictationAccuracy: number | null
  passedStages: Stage[]
  highestPassed: Stage | null
  masteryPercent: number
  lastPracticedAt: Instant | null
  nextReviewDate: string | null // 当地日历 YYYY-MM-DD
  dueToday: boolean             // 含逾期
}

export interface BackupV1 {
  format: 'koumo-backup'
  schemaVersion: 1
  exportedAt: Instant
  essays: Essay[]
  rounds: PracticeRound[]
  settings: Settings
}

export interface EssayImportV1 {
  format: 'koumo-essay'
  schemaVersion: 1
  title: string
  tags: string[]
  sentences: Pick<Sentence, 'enMarked' | 'zh'>[]
}
