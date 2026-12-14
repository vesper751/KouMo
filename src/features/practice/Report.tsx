import type { PracticeRound, Sentence } from '../../domain/types'
import { plain } from '../library/align'
import { stageNames } from './engine'

export function Report({
  round,
  sentences,
  weak,
  retry,
  retryFull,
  next,
  back,
}: {
  round: PracticeRound
  sentences: Sentence[]
  weak: Sentence[]
  retry: () => void
  retryFull: () => void
  next: () => void
  back: () => void
}) {
  const seconds = Math.round(round.activeMs / 1000)
  const words = round.dictation?.words
  return (
    <main className="page practice-sheet">
      <p className="pr-meta">
        {stageNames[round.stage]} · {round.scope === 'weak' ? '琢句重练' : '整篇练习'}
      </p>
      <h1>本轮结算</h1>
      <p role="status" className="pr-meta">
        {round.stage === 5 && round.scope === 'full'
          ? round.sentences.every((sentence) => sentence.passed)
            ? '本轮已保存 · 脱稿已通关'
            : '本轮已保存 · 脱稿已练习，订正后可重新挑战全篇'
          : '本轮已保存'}
      </p>
      <dl className="pr-metrics">
        <div>
          <dt>准确率</dt>
          <dd>{round.accuracyPercent}%</dd>
        </div>
        <div>
          <dt>WPM</dt>
          <dd>{round.wpm}</dd>
        </div>
        <div>
          <dt>用时</dt>
          <dd>
            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
          </dd>
        </div>
      </dl>
      {words && (
        <section className="pr-section">
          <h2>逐词批改</h2>
          <p className="pr-legend">
            <span className="pr-correct">正确</span>
            <span className="pr-wrong">拼错 / 多词</span>
            <span className="pr-missing">漏词</span>
          </p>
          {sentences.map((s) => (
            <p className="pr-diff" key={s.id}>
              {words
                .filter((w) => w.sentenceId === s.id)
                .map((w, i) => (
                  <span key={i}>
                    {w.kind === 'correct' ? (
                      <span className="pr-correct">{w.actual}</span>
                    ) : w.kind === 'missing' ? (
                      <ins className="pr-missing" title="漏词">
                        {w.expected}
                      </ins>
                    ) : (
                      <>
                        <del className="pr-wrong" title={w.kind === 'extra' ? '多词' : '拼错'}>
                          {w.actual}
                        </del>
                        {w.kind === 'replacement' && <ins title="应为"> {w.expected}</ins>}
                      </>
                    )}{' '}
                  </span>
                ))}
            </p>
          ))}
        </section>
      )}
      <section className="pr-section">
        <h2>逐句记录</h2>
        <table className="pr-stats">
          <thead>
            <tr>
              <th>原句</th>
              <th>失误</th>
              <th>求助</th>
            </tr>
          </thead>
          <tbody>
            {round.sentences.map((r, i) => (
              <tr key={r.sentenceId}>
                <td lang="en">
                  {round.stage === 3 && !r.passed && <span className="pr-attempted" lang="zh">已跳过 · </span>}
                  {plain(sentences[i]!.enMarked)}
                </td>
                <td>{r.mistakes}</td>
                <td>{r.hints}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <div className="pr-actions">
        {weak.length > 0 ? (
          <button className="primary" onClick={retry}>
            仅重练薄弱句（{weak.length}）
          </button>
        ) : (
          <span className="pr-correct">本轮全部句子零失误、零求助。</span>
        )}
        {round.stage < 5 && <button onClick={next}>进入下一阶</button>}
        {round.stage === 5 && <button onClick={retryFull}>重做全篇脱稿</button>}
        <button onClick={back}>返回精读</button>
      </div>
    </main>
  )
}
