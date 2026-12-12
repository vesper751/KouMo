import type { Strictness } from '../../domain/types'
import { projection } from './engine'

export function Shadow({
  target,
  draft,
  caret,
  mode,
}: {
  target: string
  draft: string
  caret: number
  mode: Strictness
}) {
  const ref = projection(target, mode),
    typed = projection(draft, mode)
  const pos = projection(draft.slice(0, caret), mode).value.length
  const cursor = ref.offsets[pos] ?? target.length
  let j = 0
  return (
    <div className="pr-shadowtext" aria-hidden="true">
      {target.split('').map((ch, i) => {
        const cursorClass = i === cursor ? ' pr-caret' : ''
        if (ref.offsets[j] !== i)
          return (
            <span key={i} className={(j < typed.value.length ? 'pr-correct' : '') + cursorClass}>
              {ch}
            </span>
          )
        const value = typed.value[j]
        const wrong = value !== undefined && value !== ref.value[j]
        j++
        return (
          <span
            key={i}
            className={(value === undefined ? '' : wrong ? 'pr-wrong' : 'pr-correct') + cursorClass}
          >
            {wrong ? (draft[typed.offsets[j - 1]!] ?? ch) : ch}
          </span>
        )
      })}
      {typed.value.length > ref.value.length && (
        <span className="pr-wrong">{typed.value.slice(ref.value.length)}</span>
      )}
      {cursor === target.length && <span className="pr-caret">&#8203;</span>}
    </div>
  )
}
