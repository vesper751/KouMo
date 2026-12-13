import { useState } from 'react'
import type { Essay, PracticeRound, Sentence, Settings, Stage } from '../../domain/types'
import { Practice } from './Practice'
import { Report } from './Report'

export interface WorkspaceProps {
  essay: Essay
  initial: Stage
  settings: Settings
  change: (patch: Partial<Settings>) => Promise<void>
  save: (round: PracticeRound) => Promise<void>
  back: () => void
}

export function Workspace({ essay, initial, settings, change, save, back }: WorkspaceProps) {
  const [attempt, setAttempt] = useState(() => ({
    id: crypto.randomUUID(),
    stage: initial,
    scope: 'full' as PracticeRound['scope'],
    sentences: essay.sentences,
  }))
  const [round, setRound] = useState<PracticeRound>()
  function start(stage: Stage, sentences = essay.sentences, scope: PracticeRound['scope'] = 'full') {
    setRound(undefined)
    setAttempt({ id: crypto.randomUUID(), stage, sentences, scope })
    window.scrollTo(0, 0)
  }
  if (round) {
    const weakIds = new Set(
      round.sentences.filter((r) => r.mistakes || r.hints || !r.passed).map((r) => r.sentenceId),
    )
    const weak: Sentence[] = attempt.sentences.filter((s) => weakIds.has(s.id))
    return (
      <Report
        round={round}
        sentences={attempt.sentences}
        weak={weak}
        retry={() => start(round.stage, weak, 'weak')}
        retryFull={() => start(round.stage)}
        next={() => start(Math.min(5, round.stage + 1) as Stage)}
        back={back}
      />
    )
  }
  return (
    <Practice
      key={attempt.id}
      {...attempt}
      essay={essay}
      settings={settings}
      change={change}
      back={back}
      switchStage={(stage) => start(stage)}
      restart={() => start(attempt.stage, attempt.sentences, attempt.scope)}
      finish={async (result) => {
        await save(result)
        setRound(result)
        window.scrollTo(0, 0)
      }}
    />
  )
}
