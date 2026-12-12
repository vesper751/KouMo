import { useRef, useState } from 'react'
import { ArrowLeft, Check, Columns2, FileUp, List, Merge, Plus, Scissors, Trash2 } from 'lucide-react'
import type { BackupV1, Essay, Sentence } from '../../domain/types'
import { align, plain, readTextFile, row, splitMarked, validateRows } from './align'
import type { Layout } from './align'
import { decode } from '../../storage/formats'
import { confirmAction } from '../../platform/confirm'

interface Props {
  original?: Essay
  onSave: (essay: Essay) => Promise<void>
  onRestore: (backup: BackupV1) => void
  onClose: () => void
}

function midpoint(text: string, english: boolean) {
  const middle = Math.floor(text.length / 2)
  const candidates = Array.from(text.matchAll(english ? /\s+/g : /[，、；。！？]/g), (m) => m.index! + 1)
  return candidates.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0] ?? middle
}

function SplitRow({
  sentence,
  commit,
  cancel,
}: {
  sentence: Sentence
  commit: (a: Sentence, b: Sentence) => void
  cancel: () => void
}) {
  const [en, setEn] = useState(midpoint(sentence.enMarked, true))
  const [zh, setZh] = useState(midpoint(sentence.zh, false))
  const [error, setError] = useState('')
  function apply() {
    try {
      const [left, right] = splitMarked(sentence.enMarked, en)
      if (!plain(left).trim() || !plain(right).trim()) throw new Error('请在英文句中选择拆分位置。')
      commit(
        { ...sentence, enMarked: left, zh: sentence.zh.slice(0, zh).trim() },
        row(right, sentence.zh.slice(zh).trim()),
      )
    } catch (e) {
      setError((e as Error).message)
    }
  }
  return (
    <div className="splitbox">
      <p>点击或在文本框内移动光标定位切分点，朱砂竖线即为拆分位置。</p>
      <div className="fields">
        {(['英文', '中文'] as const).map((lang, index) => {
          const text = index ? sentence.zh : sentence.enMarked
          const pos = index ? zh : en
          return (
            <label key={lang}>
              {lang}拆分位置
              <textarea
                readOnly
                value={text}
                onSelect={(e) => (index ? setZh : setEn)(e.currentTarget.selectionStart)}
              />
              <small>
                {text.slice(0, pos)}
                <b className="divider-mark">│</b>
                {text.slice(pos)}
              </small>
            </label>
          )
        })}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions" style={{ marginTop: 12 }}>
        <button className="primary" onClick={apply}>
          确认拆分
        </button>
        <button onClick={cancel}>取消</button>
      </div>
    </div>
  )
}

export function Editor({ original, onSave, onRestore, onClose }: Props) {
  const [title, setTitle] = useState(original?.title ?? '')
  const [tags, setTags] = useState(original?.tags.join('，') ?? '')
  const [rows, setRows] = useState<Sentence[]>(original?.sentences ?? [])
  const [step, setStep] = useState<'input' | 'proof'>(original ? 'proof' : 'input')
  const [layout, setLayout] = useState<Layout>('columns')
  const [english, setEnglish] = useState('')
  const [chinese, setChinese] = useState('')
  const [split, setSplit] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  function proof(next: Sentence[]) {
    if (!next.length) {
      setError('请先粘贴文本或选择一个文件。')
      return
    }
    setRows(next)
    setStep('proof')
    setSplit('')
    setError('')
  }

  async function read(file?: File) {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      if (!/\.(txt|md|json)$/i.test(file.name)) throw new Error('请选择 TXT、MD 或 JSON 文件。')
      const text = await file.text()
      if (/\.json$/i.test(file.name)) {
        const data = decode(text)
        if (data.format === 'koumo-backup') {
          onRestore(data)
          return
        }
        setTitle(data.title)
        setTags(data.tags.join('，'))
        proof(data.sentences.map((s) => row(s.enMarked, s.zh)))
      } else {
        const data = readTextFile(text, file.name)
        setEnglish(data.body)
        setChinese('')
        setTitle(data.title)
        setLayout(data.layout)
        proof(align(data.body, '', data.layout))
      }
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function update(id: string, patch: Partial<Sentence>) {
    setRows((items) => items.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  async function save() {
    setError('')
    setBusy(true)
    try {
      if (!title.trim()) throw new Error('请填写范文标题。')
      const sentences = rows.map((s) => ({ ...s, enMarked: s.enMarked.trim(), zh: s.zh.trim() }))
      validateRows(sentences)
      const now = new Date().toISOString()
      await onSave({
        id: original?.id ?? crypto.randomUUID(),
        createdAt: original?.createdAt ?? now,
        updatedAt: now,
        revision: original?.revision ?? 1,
        title: title.trim(),
        tags: [
          ...new Set(
            tags
              .split(/[,，、]/)
              .map((s) => s.trim())
              .filter(Boolean),
          ),
        ],
        sentences,
      })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const err = error && (
    <p className="error" role="alert">
      {error}
    </p>
  )

  return (
    <main className="page editor">
      <div className="page-topbar">
        <button className="ghost back-btn" onClick={onClose}>
          <ArrowLeft />
          返回文库
        </button>
        {!original && (
          <div className="step-indicator" aria-label="导入步骤">
            <div className={'step-item ' + (step === 'input' ? 'active' : 'done')}>
              <span>1</span>导入文本
            </div>
            <span>/</span>
            <div className={'step-item ' + (step === 'proof' ? 'active' : '')}>
              <span>2</span>分句校对
            </div>
          </div>
        )}
      </div>

      <div className="editor-header">
        <h1>{original ? '编辑范文' : step === 'proof' ? '校对句对' : '导入范文'}</h1>
      </div>

      {step === 'input' ? (
        <div className="panel-card">
          <div
            role="button"
            tabIndex={0}
            className={'dropzone ' + (drag ? 'drag' : '')}
            onClick={() => !busy && fileInput.current?.click()}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !busy) {
                e.preventDefault()
                fileInput.current?.click()
              }
            }}
            onDragOver={(e) => {
              e.preventDefault()
              setDrag(true)
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDrag(false)
              if (!busy) void read(e.dataTransfer.files[0])
            }}
          >
            <div className="dropzone-icon">
              <FileUp size={18} />
            </div>
            <div className="dropzone-title">点击选择文件，或拖放到此处</div>
            <div className="dropzone-sub">支持 .txt、.md 文本或叩墨 .json 范文</div>
            <input
              type="file"
              hidden
              ref={fileInput}
              accept=".txt,.md,.json"
              onChange={(e) => {
                void read(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </div>

          <div className="editor-modebar">
            <div className="segmented" role="group" aria-label="粘贴格式">
              <button aria-pressed={layout === 'columns'} onClick={() => setLayout('columns')}>
                <Columns2 />
                分栏粘贴
              </button>
              <button aria-pressed={layout === 'alternating'} onClick={() => setLayout('alternating')}>
                <List />
                交替粘贴
              </button>
            </div>
            <span className="editor-hint">
              支持用 <code>**重点词块**</code> 标注留白优先词
            </span>
          </div>

          <div className={layout === 'columns' ? 'fields' : ''}>
            <label>
              {layout === 'columns' ? '英文原文' : '中英交替文本'}
              <textarea
                className="tall"
                value={english}
                onChange={(e) => setEnglish(e.target.value)}
                placeholder={
                  layout === 'columns'
                    ? '粘贴完整英文范文，系统将自动按句切分…'
                    : '一行英文，下一行写对应中文，交替排列…'
                }
              />
            </label>
            {layout === 'columns' && (
              <label>
                中文翻译（可选）
                <textarea
                  className="tall"
                  value={chinese}
                  onChange={(e) => setChinese(e.target.value)}
                  placeholder="粘贴对应中文翻译，可留空稍后补充…"
                />
              </label>
            )}
          </div>

          {err}

          <div className="savebar">
            <span className="editor-hint">下一步可对自动分句结果进行合并、拆分或逐句微调</span>
            <button
              className="primary"
              disabled={busy}
              onClick={() => proof(align(english, chinese, layout))}
            >
              分句并校对
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="panel-card">
            <div className="fields">
              <label>
                范文标题
                <input
                  placeholder="例如：IELTS Task 2 · Urban Green Space"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label>
                分类标签
                <input
                  placeholder="多个标签用逗号分隔，如：雅思，议论文"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                />
              </label>
            </div>
          </div>

          <div className="sectionhead">
            <h2>
              逐句校对 <small>共 {rows.length} 组</small>
            </h2>
            <span className="editor-hint">
              用 <code>**词块**</code> 标记核心表达
            </span>
          </div>

          <div className="pair-list">
            {rows.map((s, i) => (
              <section key={s.id} className="pair">
                <div className="pair-head">
                  <div className="pairnum">第 {String(i + 1).padStart(2, '0')} 组</div>
                  <div className="rowtools">
                    <button onClick={() => setSplit(split === s.id ? '' : s.id)}>
                      <Scissors />
                      拆分
                    </button>
                    <button
                      disabled={i + 1 === rows.length}
                      onClick={() => {
                        const n = rows[i + 1]!
                        setRows([
                          ...rows.slice(0, i),
                          {
                            ...s,
                            enMarked: [s.enMarked, n.enMarked].filter(Boolean).join(' '),
                            zh: s.zh + n.zh,
                          },
                          ...rows.slice(i + 2),
                        ])
                        setSplit('')
                      }}
                    >
                      <Merge />
                      合并下句
                    </button>
                    <button onClick={() => setRows([...rows.slice(0, i + 1), row(), ...rows.slice(i + 1)])}>
                      <Plus />
                      插入
                    </button>
                    <button className="danger" onClick={() => setRows(rows.filter((r) => r.id !== s.id))}>
                      <Trash2 />
                      移除
                    </button>
                  </div>
                </div>

                <div className="fields">
                  <label>
                    英文
                    <textarea
                      aria-label="英文"
                      value={s.enMarked}
                      onChange={(e) => update(s.id, { enMarked: e.target.value })}
                    />
                  </label>
                  <label>
                    中文
                    <textarea
                      aria-label="中文"
                      value={s.zh}
                      onChange={(e) => update(s.id, { zh: e.target.value })}
                    />
                  </label>
                </div>

                {split === s.id && (
                  <SplitRow
                    sentence={s}
                    cancel={() => setSplit('')}
                    commit={(a, b) => {
                      setRows([...rows.slice(0, i), a, b, ...rows.slice(i + 1)])
                      setSplit('')
                    }}
                  />
                )}
              </section>
            ))}
          </div>

          <div style={{ marginTop: 14 }}>
            <button onClick={() => setRows([...rows, row()])}>
              <Plus />
              添加句对
            </button>
          </div>

          {err}

          <div className="savebar">
            {!original ? (
              <button
                className="ghost"
                onClick={async () => {
                  if (await confirmAction('重新导入将替换当前校对结果，继续吗？')) {
                    setStep('input')
                    setError('')
                  }
                }}
              >
                返回重新导入
              </button>
            ) : (
              <span />
            )}
            <button className="primary" disabled={busy} onClick={save}>
              <Check />
              保存到文库
            </button>
          </div>
        </>
      )}
    </main>
  )
}
