import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { ArrowLeft, Volume2, VolumeX, AudioLines } from 'lucide-react'
import type { Essay, PracticeRound, Sentence, SentenceResult, Settings, Stage } from '../../domain/types'
import { plain } from '../library/align'
import { speakSentence } from '../library/speech'
import {
  changedRange,
  cloze,
  correctionHint,
  correctWord,
  equal,
  firstLetters,
  gradeDictation,
  hintAt,
  manuscriptCursor,
  scoreEdit,
  sentenceCorrections,
  stageIds,
  stageNames,
  tokens,
  wordCount,
} from './engine'
import { createKeys } from './audio'
import { confirmAction } from '../../platform/confirm'
import { Preferences } from './Controls'
import { Shadow } from './Shadow'
import type { Correction } from './engine'

interface Props {
  id: string
  stage: Stage
  scope: PracticeRound['scope']
  essay: Essay
  sentences: Sentence[]
  settings: Settings
  change: (patch: Partial<Settings>) => Promise<void>
  finish: (round: PracticeRound) => Promise<void>
  switchStage: (s: Stage) => void
  restart: () => void
  back: () => void
}
const round2 = (n: number) => Math.round(n * 100) / 100

export function Practice({
  id,
  stage,
  scope,
  essay,
  sentences,
  settings: savedSettings,
  change,
  finish,
  switchStage,
  restart,
  back,
}: Props) {
  const [pendingPreferences, setPendingPreferences] = useState<Partial<Settings>>({})
  const settings = { ...savedSettings, ...pendingPreferences }
  const [index, setIndex] = useState(0)
  const [draft, setDraft] = useState('')
  const [caret, setCaret] = useState(0)
  const [slots, setSlots] = useState<string[]>([])
  const [slot, setSlot] = useState(0)
  const [notice, setNotice] = useState('')
  const [reviewing, setReviewing] = useState(false)
  const [hint, setHint] = useState({ key: '', value: '', depth: 0 })
  const [saving, setSaving] = useState(false)
  const [changing, setChanging] = useState(false)
  const [pending, setPending] = useState<PracticeRound>()
  const input = useRef<HTMLTextAreaElement>(null)
  const blanks = useRef<(HTMLInputElement | null)[]>([])
  const paper = useRef<HTMLDivElement>(null)
  const checking = useRef<HTMLButtonElement>(null)
  const gate = useRef(false)
  const dirty = useRef(false)
  const [clock] = useState(() => ({ startedAt: '', running: null as number | null, ms: 0 }))
  const [audio] = useState(createKeys)
  const [stats] = useState(() =>
    sentences.map((s): SentenceResult => ({ sentenceId: s.id, mistakes: 0, hints: 0, passed: false })),
  )
  const totals = useRef({ typed: 0, graded: 0, wrong: 0 })
  // Grading options belong to this attempt. Another tab changing its preferences cannot change this answer key.
  const [grading, setGrading] = useState(() => ({
    strictness: settings.strictness,
    clozePercent: settings.clozePercent,
  }))
  const fullDictation = stage === 5 && scope === 'full'
  const dictationRetry = stage === 5 && scope === 'weak'
  const mode = grading.strictness
  const current = sentences[index]!
  const originalNumber = essay.sentences.findIndex((sentence) => sentence.id === current.id) + 1
  const target = plain(current.enMarked)
  const corrections = useMemo(
    () => reviewing ? sentenceCorrections(current, draft, mode) : [],
    [reviewing, current, draft, mode],
  )
  const holes = useMemo(() => cloze(current.enMarked, grading.clozePercent), [current, grading])
  const reference = useMemo(
    () => sentences.flatMap((s, i) => tokens(plain(s.enMarked), mode).map((t) => ({ ...t, index: i }))),
    [sentences, mode],
  )
  const prefix = fullDictation ? draft.slice(0, caret) : ''
  const cursor = useMemo(() => manuscriptCursor(reference, prefix, mode), [reference, prefix, mode])
  const hintWord = reference[cursor.index]
  const position = fullDictation ? (hintWord?.index ?? sentences.length - 1) : index
  const positionSentence = sentences[position]!
  const latest = useRef(settings)
  latest.current = settings

  function touch() {
    dirty.current = true
    if (!clock.startedAt) clock.startedAt = new Date().toISOString()
    if (clock.running === null && !document.hidden) clock.running = performance.now()
  }
  function pause() {
    if (clock.running !== null) {
      clock.ms += performance.now() - clock.running
      clock.running = null
    }
  }
  useEffect(() => {
    const visibility = () => {
      if (document.hidden) pause()
      else if (clock.startedAt && clock.running === null && !gate.current)
        clock.running = performance.now()
    }
    document.addEventListener('visibilitychange', visibility)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      audio.close()
      try {
        window.speechSynthesis?.cancel()
      } catch {
        /* Optional WebView service. */
      }
    }
  }, [clock, audio])
  useEffect(() => {
    if (stage === 2) blanks.current[0]?.focus()
    else input.current?.focus()
  }, [index, stage])
  useEffect(() => {
    if (settings.autoReadSentence) speakSentence(positionSentence.enMarked, latest.current)
  }, [positionSentence, settings.autoReadSentence])
  function feedback(kind: 'key' | 'error' | 'complete') {
    audio.play(kind, settings.soundEnabled)
    if (kind === 'error' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      paper.current?.animate?.(
        [
          { transform: 'translateX(0)' },
          { transform: 'translateX(-2px)' },
          { transform: 'translateX(2px)' },
          { transform: 'translateX(0)' },
        ],
        { duration: 115 },
      )
    }
  }
  function edit(value: string, pos: number, field?: number) {
    if (gate.current || pending) return
    touch()
    setHint({ key: '', value: '', depth: 0 })
    setNotice('')
    const previous = field === undefined ? draft : (slots[field] ?? '')
    const change = changedRange(previous, value)
    totals.current.typed += change.end - change.start
    let errors = 0
    if (!fullDictation) {
      const score = scoreEdit(previous, value, field === undefined ? target : holes[field]!.text, mode)
      totals.current.graded += score.graded
      totals.current.wrong += score.mistakes
      stats[index]!.mistakes += score.mistakes
      errors = score.mistakes
    }
    if (change.end > change.start) feedback(errors ? 'error' : 'key')
    if (field === undefined) {
      setDraft(value)
      setCaret(pos)
    } else {
      const next = [...slots]
      next[field] = value
      setSlots(next)
      setSlot(field)
      if (equal(value, holes[field]!.text, mode)) {
        const missing = holes.findIndex((h, i) => i > field && !equal(next[i] ?? '', h.text, mode))
        if (missing >= 0) blanks.current[missing]?.focus()
        else if (holes.every((h, i) => equal(next[i] ?? '', h.text, mode))) checking.current?.focus()
      }
    }
  }
  function selectIssue(issue: Correction) {
    input.current?.focus()
    input.current?.setSelectionRange(issue.start, issue.end)
  }
  function applyCorrection(issue: Correction) {
    if (gate.current || pending) return
    const fixed = correctWord(draft, issue)
    stats[index]!.hints++
    setHint({ key: '', value: '', depth: 0 })
    setNotice('')
    setDraft(fixed.text)
    setCaret(fixed.caret)
    input.current?.focus()
    requestAnimationFrame(() => input.current?.setSelectionRange(fixed.caret, fixed.caret))
  }
  function showHint() {
    if (gate.current || pending) return
    if (stage === 3) {
      const issue = reviewing ? corrections[0] : sentenceCorrections(current, draft, mode)[0]
      if (!issue) {
        setNotice('本句已写对，按 Enter 继续。')
        input.current?.focus()
        return
      }
      const key = 'word-' + issue.start
      const depth = hint.key === key ? hint.depth + 1 : 1
      const value = correctionHint(issue, mode, depth)
      if (hint.key !== key || hint.value !== value) {
        touch()
        stats[index]!.hints++
        setHint({ key, value, depth })
      }
      setNotice('')
      if (reviewing || issue.kind === 'extra') selectIssue(issue)
      else input.current?.focus()
      return
    }
    const key = [position, slot, caret].join('-')
    const depth = hint.key === key ? hint.depth + 1 : 1
    const expected = fullDictation ? (hintWord?.raw ?? '') : stage === 2 ? holes[slot]!.text : target
    const given =
      fullDictation ? cursor.fragment : stage === 2 ? (slots[slot] ?? '') : draft.slice(0, caret)
    const value = hintAt(expected, given, mode, depth)
    if (!value || (hint.key === key && hint.value === value)) return
    touch()
    stats[position]!.hints++
    setHint({ key, value, depth })
    setNotice('')
  }
  async function persist(result: PracticeRound) {
    if (gate.current) return
    gate.current = true
    pause()
    setSaving(true)
    setPending(result)
    try {
      await finish(result)
    } catch (e) {
      setNotice(e instanceof Error ? e.message : '保存失败，请重试。')
      gate.current = false
      setSaving(false)
    }
  }
  function check(skip = false) {
    if (gate.current || changing) return
    if (pending) {
      void persist(pending)
      return
    }
    if (fullDictation && !draft.trim()) {
      setNotice('请先输入默写内容，再交卷。')
      input.current?.focus()
      return
    }
    touch()
    if (!fullDictation) {
      const correct =
        stage === 2
          ? holes.every((h, i) => equal(slots[i] ?? '', h.text, mode))
          : equal(draft, target, mode)
      if (!correct && stage === 3 && skip) {
        const remaining = sentenceCorrections(current, draft, mode)
          .filter((issue) => issue.kind === 'missing')
          .reduce((sum, issue) => sum + issue.expected.length, 0)
        totals.current.graded += remaining
        totals.current.wrong += remaining
        stats[index]!.mistakes = Math.max(1, stats[index]!.mistakes)
      } else if (!correct) {
        stats[index]!.mistakes++
        feedback('error')
        if (stage === 3) {
          setHint({ key: '', value: '', depth: 0 })
          if (!draft.trim()) {
            setNotice('请先写下英文，或按 Tab 查看首词提示。')
            input.current?.focus()
            return
          }
          setReviewing(true)
          setNotice('')
          const first = sentenceCorrections(current, draft, mode)[0]
          if (first) selectIssue(first)
          return
        }
        setNotice(dictationRetry ? '这句还有出入。按 Tab 提示字母，修改后再核对。' : '尚有未对齐的内容，请继续修改。')
        if (stage === 2)
          blanks.current[holes.findIndex((h, i) => !equal(slots[i] ?? '', h.text, mode))]?.focus()
        else input.current?.focus()
        return
      }
      stats[index]!.passed = correct
      if (index + 1 < sentences.length) {
        if (correct) feedback('complete')
        setReviewing(false)
        setDraft('')
        setSlots([])
        setSlot(0)
        setCaret(0)
        setHint({ key: '', value: '', depth: 0 })
        setNotice('')
        setIndex(index + 1)
        return
      }
    }
    pause()
    const words = fullDictation ? gradeDictation(sentences, draft, mode) : undefined
    if (words) {
      const byId = new Map(stats.map((s) => [s.sentenceId, s]))
      for (const w of words) if (w.kind !== 'correct') byId.get(w.sentenceId)!.mistakes++
      stats.forEach((s) => {
        s.passed = s.mistakes === 0
      })
    }
    feedback('complete')
    const accuracy = words
      ? words.length
        ? (100 * words.filter((w) => w.kind === 'correct').length) / words.length
        : 100
      : 100 * (1 - totals.current.wrong / Math.max(1, totals.current.graded))
    const ms = Math.max(1, Math.round(clock.ms))
    void persist({
      id,
      essayId: essay.id,
      revision: essay.revision,
      stage,
      scope,
      options: {
        ...grading,
        showWordGuides: settings.showWordGuides,
        showFullTranslation: settings.showFullTranslation,
      },
      startedAt: clock.startedAt,
      finishedAt: new Date().toISOString(),
      activeMs: ms,
      typedCharacters: totals.current.typed,
      accuracyPercent: round2(accuracy),
      wpm: round2((totals.current.typed * 12000) / ms),
      sentences: stats.map((s) => ({ ...s })),
      ...(words ? { dictation: { submittedText: draft, words } } : {}),
    })
  }
  const checkRef = useRef(check)
  checkRef.current = check
  useEffect(() => {
    if (stage !== 4 || !draft || !equal(draft, target, mode) || saving || pending || changing) return
    const timer = window.setTimeout(() => checkRef.current(), 280)
    return () => window.clearTimeout(timer)
  }, [stage, draft, target, mode, saving, pending, changing])

  function shortcuts(e: KeyboardEvent<HTMLElement>) {
    if (e.nativeEvent.isComposing || pending || changing) return
    if (e.ctrlKey && e.code === 'Space') {
      e.preventDefault()
      speakSentence(positionSentence.enMarked, settings)
    } else if (
      (e.ctrlKey && e.key === 'Enter') ||
      (!fullDictation && (stage !== 3 || e.target instanceof HTMLTextAreaElement) &&
        e.key === 'Enter' && !e.shiftKey && !e.altKey && !e.metaKey)
    ) {
      e.preventDefault()
      if (!e.repeat) check()
    } else if (
      e.key === 'Tab' &&
      !e.shiftKey &&
      !e.ctrlKey &&
      (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement)
    ) {
      e.preventDefault()
      showHint()
    }
  }
  function canLeave() {
    return !dirty.current || confirmAction('离开本轮将清除未保存的输入，继续吗？')
  }
  async function preferences(patch: Partial<Settings>) {
    if (changing || saving || pending) return
    const reset =
      (patch.strictness !== undefined && patch.strictness !== mode) ||
      (stage === 2 && patch.clozePercent !== undefined && patch.clozePercent !== grading.clozePercent)
    if (reset && dirty.current && !(await confirmAction('更改评分设置将重新开始本轮，继续吗？'))) return
    setChanging(true)
    setPendingPreferences(patch)
    try {
      await change(patch)
      if (reset && dirty.current) restart()
      else if (reset)
        setGrading((g) => ({
          strictness: patch.strictness ?? g.strictness,
          clozePercent: patch.clozePercent ?? g.clozePercent,
        }))
    } catch (e) {
      setNotice(e instanceof Error ? e.message : '设置保存失败。')
    } finally {
      setPendingPreferences({})
      setChanging(false)
    }
  }
  const fraction =
    stage === 2
      ? holes.filter((h, i) => equal(slots[i] ?? '', h.text, mode)).length / holes.length
      : Math.min(1, draft.length / Math.max(1, target.length))
  const done = fullDictation ? Math.min(reference.length, tokens(draft, mode).length) : index + fraction
  const max = fullDictation ? Math.max(1, reference.length) : sentences.length
  const locked = saving || !!pending
  const inputProps = {
    ref: input,
    value: draft,
    disabled: locked,
    spellCheck: false,
    autoComplete: 'off',
    autoCapitalize: 'off',
    autoCorrect: 'off',
    lang: 'en',
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) =>
      edit(e.target.value, e.target.selectionStart),
    onSelect: (e: React.SyntheticEvent<HTMLTextAreaElement>) => setCaret(e.currentTarget.selectionStart),
  }
  return (
    <main className="page practice-sheet">
      <div className="pr-bar">
        <button
          className="ghost"
          disabled={saving}
          onClick={async () => {
            if (await canLeave()) back()
          }}
        >
          <ArrowLeft />
          返回精读
        </button>
        <select
          aria-label="切换阶段"
          disabled={locked || changing}
          value={stage}
          onChange={async (e) => {
            const selected = Number(e.target.value) as Stage
            if (await canLeave()) switchStage(selected)
          }}
        >
          {stageIds.map((n) => (
            <option value={n} key={n}>
              {n} · {stageNames[n]}
            </option>
          ))}
        </select>
        <button
          className="icon"
          aria-label={settings.soundEnabled ? '静音' : '启用键音'}
          aria-pressed={settings.soundEnabled}
          disabled={locked || changing}
          onClick={() => void preferences({ soundEnabled: !settings.soundEnabled })}
        >
          {settings.soundEnabled ? <Volume2 /> : <VolumeX />}
        </button>
        <Preferences
          settings={{
            ...settings,
            strictness: mode,
            clozePercent: stage === 2 ? grading.clozePercent : settings.clozePercent,
          }}
          pending={locked || changing}
          change={(p) => void preferences(p)}
        />
      </div>
      <h1 className="pr-title">{essay.title}</h1>
      <div className="pr-position">
        <span>
          {scope === 'weak' ? '琢句重练 · ' : ''}
          {stageNames[stage]} ·{' '}
          {fullDictation ? '全篇默写' : '第 ' + (index + 1) + ' / ' + sentences.length + ' 句'}
        </span>
        <div className="pr-dots" aria-label="句子进度">
          {sentences.map((s, i) => (
            <i
              key={s.id}
              title={'第 ' + (i + 1) + ' 句'}
              className={i === position ? 'current' : i < position ? (stage === 3 && !stats[i]!.passed ? 'skipped' : 'done') : ''}
            />
          ))}
        </div>
      </div>
      <progress className="pr-progress" aria-label="本轮进度" value={Math.max(0, done)} max={max} />
      <section className="pr-desk" onKeyDown={shortcuts}>
        <div ref={paper}>
          {stage === 1 && (
            <div className="pr-shadow">
              <Shadow target={target} draft={draft} caret={caret} mode={mode} />
              <textarea
                {...inputProps}
                className="pr-shadow-input"
                aria-label="影印跟打"
                aria-description={target}
              />
            </div>
          )}
          {stage === 2 && (
            <div lang="en" className="pr-cloze">
              {holes.map((h, i) => (
                <Fragment key={h.start}>
                  {target.slice(i ? holes[i - 1]!.end : 0, h.start)}
                  <input
                    ref={(el) => {
                      blanks.current[i] = el
                    }}
                    aria-label={'第 ' + (i + 1) + ' 空'}
                    autoCapitalize="off"
                    autoCorrect="off"
                    autoComplete="off"
                    spellCheck={false}
                    className={equal(slots[i] ?? '', h.text, mode) ? 'pr-filled' : ''}
                    disabled={locked}
                    value={slots[i] ?? ''}
                    style={{ width: Math.max(2.8, h.text.length + 1.2) + 'ch' }}
                    onFocus={() => {
                      setSlot(i)
                      setHint({ key: '', value: '', depth: 0 })
                    }}
                    onChange={(e) => edit(e.target.value, e.target.selectionStart ?? 0, i)}
                  />
                </Fragment>
              ))}
              {target.slice(holes.at(-1)!.end)}
            </div>
          )}
          {stage === 3 && (
            <p className="pr-first" lang="en">
              {firstLetters(target)}
            </p>
          )}
          {stage < 5 && (
            <p className={stage === 4 ? 'pr-prompt' : 'pr-translation'}>
              {current.zh || '本句尚未添加译文'}
            </p>
          )}
          {dictationRetry && (
            <>
              <p className="pr-meta">原文第 {originalNumber} 句</p>
              {current.zh ? (
                <p className="pr-prompt">{current.zh}</p>
              ) : (
                <>
                  <p className="pr-translation">本句无中文译文，可按首字母回忆。</p>
                  <p className="pr-first" lang="en">{firstLetters(target)}</p>
                </>
              )}
            </>
          )}
          {(stage === 4 || dictationRetry) && settings.showWordGuides && (
            <div className="pr-guides" aria-label={wordCount(target) + ' 个词'}>
              {Array.from({ length: wordCount(target) }, (_, i) => (
                <i key={i} />
              ))}
            </div>
          )}
          {fullDictation && (
            <>
              <button
                className="ghost pr-zh-toggle"
                aria-pressed={settings.showFullTranslation}
                disabled={locked || changing}
                onClick={() => void preferences({ showFullTranslation: !settings.showFullTranslation })}
              >
                {settings.showFullTranslation ? '收起全文中文' : '展开全文中文'}
              </button>
              {settings.showFullTranslation && (
                <ol className="pr-translations">
                  {sentences.map((s) => (
                    <li key={s.id}>{s.zh || '本句尚未添加译文'}</li>
                  ))}
                </ol>
              )}
            </>
          )}
          {stage >= 3 && (
            <textarea
              {...inputProps}
              className={'pr-manuscript' + (fullDictation ? ' full' : '')}
              aria-label={fullDictation ? '整篇默写' : '逐句默写'}
              placeholder={fullDictation ? '在此默写全文…' : '在此写下英文…'}
            />
          )}
        </div>
        <div className="pr-status" aria-live="polite">
          {notice ||
            (hint.value && (
              <>
                提示 <b lang="en">{hint.value}</b>
              </>
            ))}
          {reviewing && !notice && (
            corrections.length ? (
              <div className="pr-corrections">
                <p>{corrections.length} 处需修改，点击下方词条可直接订正。</p>
                {corrections.map((issue) => (
                  <button
                    key={issue.start + '-' + issue.word + '-' + issue.kind}
                    disabled={locked}
                    onClick={() => applyCorrection(issue)}
                  >
                    {issue.kind === 'extra' ? '多写' : '第 ' + issue.word + ' 词'}
                    {issue.kind === 'missing' && '漏写'}
                    {issue.actual && <del className="pr-wrong" lang="en">{issue.actual}</del>}
                    {issue.kind === 'replacement' && '→'}
                    {issue.expected && <strong className={issue.kind === 'missing' ? 'pr-missing' : 'pr-correct'} lang="en">{issue.expected}</strong>}
                  </button>
                ))}
              </div>
            ) : <p className="pr-correct">本句已写对，按 Enter 继续。</p>
          )}
        </div>
        <div className="pr-actions">
          <button ref={checking} className="primary" disabled={saving || changing} onClick={() => check()}>
            {saving
              ? '正在保存…'
              : pending
                ? '重试保存'
                : fullDictation
                  ? '交卷批改'
                  : index === sentences.length - 1
                    ? '核对并结算'
                    : '核对 / 下一句'}
          </button>
          {stage === 3 && !locked && !equal(draft, target, mode) && (
            <button className="ghost" disabled={changing} onClick={() => check(true)}>
              {index === sentences.length - 1 ? '跳过并结算' : '跳过本句'}
            </button>
          )}
          <button className="ghost" disabled={locked} onClick={showHint}>
            提示字母
          </button>
          <button
            className="ghost"
            disabled={locked}
            onClick={() => speakSentence(positionSentence.enMarked, settings)}
          >
            <AudioLines />
            朗读当前句
          </button>
        </div>
        <div className="pr-shortcuts">
          <span>
            <kbd>Tab</kbd> 提示字母
          </span>
          <span>
            <kbd>Ctrl + Space</kbd> 朗读
          </span>
          <span>
            <kbd>{fullDictation ? 'Ctrl + Enter' : 'Enter'}</kbd> {fullDictation ? '交卷' : '核对 / 下一句'}
          </span>
        </div>
      </section>
    </main>
  )
}
