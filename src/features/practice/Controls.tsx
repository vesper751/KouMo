import { Check, SlidersHorizontal } from 'lucide-react'
import type { Settings, Stage } from '../../domain/types'
import { stageNames, stageIds } from './engine'

export function Entry({
  attempted,
  dictationAccuracy,
  passed,
  start,
}: {
  attempted: Stage[]
  dictationAccuracy: number | null
  passed: Stage[]
  start: (stage: Stage) => void
}) {
  const next = stageIds.find((s) => !passed.includes(s))
  return (
    <div className="pr-entry" aria-label="五阶练习入口">
      <div className="pr-steps">
        {stageIds.map((s) => {
          const cleared = passed.includes(s)
          const practiced = attempted.includes(s)
          const status = cleared ? '已通关' : practiced ? '已练习' : '未练习'
          return (
            <button
              key={s}
              className={cleared ? 'pr-cleared' : ''}
              onClick={() => start(s)}
              aria-label={s + ' · ' + stageNames[s] + '（' + status + '）'}
              title={status}
            >
              {cleared && <Check size={13} />} {s} · {stageNames[s]}
              {s === 5 && dictationAccuracy !== null ? (
                <small className={cleared ? undefined : 'pr-attempted'}>上次 {dictationAccuracy}%</small>
              ) : practiced && !cleared ? (
                <small className="pr-attempted">已练习</small>
              ) : null}
            </button>
          )
        })}
      </div>
      <button className="primary" onClick={() => start(next ?? 5)}>
        {next ? '开始下一未通关阶段 · ' + stageNames[next] : '重温脱稿'}
      </button>
    </div>
  )
}

export function Preferences({
  settings,
  change,
  pending,
}: {
  settings: Settings
  change: (patch: Partial<Settings>) => void
  pending: boolean
}) {
  return (
    <details className="pr-prefs">
      <summary>
        <SlidersHorizontal size={16} />
        练习设置
      </summary>
      <fieldset disabled={pending} className="pr-options">
        <label>
          校验严格度
          <select
            aria-label="校验严格度"
            value={settings.strictness}
            onChange={(e) => change({ strictness: e.target.value as Settings['strictness'] })}
          >
            <option value="relaxed">宽松模式</option>
            <option value="strict">严格模式</option>
          </select>
        </label>
        <label>
          挖空比例
          <select
            aria-label="挖空比例"
            value={settings.clozePercent}
            onChange={(e) =>
              change({ clozePercent: Number(e.target.value) as Settings['clozePercent'] })
            }
          >
            {[30, 50, 70].map((n) => (
              <option value={n} key={n}>
                {n}%
              </option>
            ))}
          </select>
        </label>
        <label>
          口音
          <select
            aria-label="口音"
            value={settings.speechAccent}
            onChange={(e) => change({ speechAccent: e.target.value as Settings['speechAccent'] })}
          >
            <option value="en-GB">英音</option>
            <option value="en-US">美音</option>
          </select>
        </label>
        <label>
          朗读语速
          <select
            aria-label="朗读语速"
            value={settings.speechRate}
            onChange={(e) => change({ speechRate: Number(e.target.value) })}
          >
            {[...new Set([0.65, 0.8, 1, 1.2, 1.5, settings.speechRate])]
              .sort((a, b) => a - b)
              .map((n) => (
                <option key={n} value={n}>
                  {n}×
                </option>
              ))}
          </select>
        </label>
        <label className="pr-full">
          主题
          <select
            aria-label="练习主题"
            value={settings.theme}
            onChange={(e) => change({ theme: e.target.value as Settings['theme'] })}
          >
            <option value="paper">宣纸素笺</option>
            <option value="night">松烟夜读</option>
          </select>
        </label>
        <div className="pr-checks">
          {(
            [
              ['showWordGuides', '词数占位横线'],
              ['showFullTranslation', '全文中文对照'],
              ['autoReadSentence', '切句自动朗读'],
              ['soundEnabled', '键盘音效'],
            ] as const
          ).map(([key, label]) => (
            <label className="pr-check" key={key}>
              <input
                type="checkbox"
                checked={settings[key]}
                onChange={(e) => change({ [key]: e.target.checked })}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    </details>
  )
}
