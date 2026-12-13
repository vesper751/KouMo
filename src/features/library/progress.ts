import type { Essay, EssayProgress, PracticeRound, Stage } from '../../domain/types'

const intervals = [1, 2, 4, 7, 15]
function day(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

export function progressOf(essay: Essay, rounds: PracticeRound[], today = new Date()): EssayProgress {
  const history = rounds
    .filter((r) => r.essayId === essay.id)
    .sort((a, b) => Date.parse(a.finishedAt) - Date.parse(b.finishedAt))
  const current = history.filter((r) => r.revision === essay.revision)
  const attempted = new Set<Stage>()
  const passed = new Set<Stage>()
  const reviewDays = new Set<string>()
  for (const round of current) {
    if (round.scope !== 'full') continue
    attempted.add(round.stage)
    const successful = new Set(round.sentences.filter((s) => s.passed).map((s) => s.sentenceId))
    if (essay.sentences.every((s) => successful.has(s.id))) {
      passed.add(round.stage)
      reviewDays.add(day(new Date(round.finishedAt)))
    }
  }
  const passedStages = [...passed].sort()
  const last = current.at(-1)
  let nextReviewDate: string | null = null
  if (last) {
    const next = new Date(last.finishedAt)
    next.setDate(next.getDate() + intervals[Math.min(4, Math.max(0, reviewDays.size - 1))]!)
    nextReviewDate = day(next)
  }
  return {
    attemptedStages: [...attempted].sort(),
    dictationAccuracy: current.filter((r) => r.stage === 5 && r.scope === 'full').at(-1)?.accuracyPercent ?? null,
    passedStages,
    highestPassed: passedStages.at(-1) ?? null,
    masteryPercent: passed.size * 20,
    lastPracticedAt: history.at(-1)?.finishedAt ?? null,
    nextReviewDate,
    dueToday: !!nextReviewDate && nextReviewDate <= day(today),
  }
}
