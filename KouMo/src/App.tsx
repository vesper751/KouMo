import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  Database,
  FileUp,
  Github,
  Moon,
  Pencil,
  Plus,
  Search,
  Sun,
  Trash2,
  Volume2,
  X,
} from 'lucide-react'
import type { BackupV1, Essay, Stage } from './domain/types'
import { Editor } from './features/library/Editor'
import { plain } from './features/library/align'
import { progressOf } from './features/library/progress'
import { speakSentence } from './features/library/speech'
import { Entry } from './features/practice/Controls'
import { confirmAction } from './platform/confirm'
import { Workspace } from './features/practice/Workspace'
import { stageNames as stages, stageIds as stageNums } from './features/practice/engine'
import {
  cachedSettings,
  deleteEssay,
  listenLibraryChange,
  makeBackup,
  readLibrary,
  recordPracticeRound,
  restoreBackup,
  saveEssay,
  setTheme,
  updateSettings,
} from './storage/library'
import type { Library } from './storage/library'
import { decode, downloadJson } from './storage/formats'

type Page = { kind: 'library' } | { kind: 'reader'; id: string } | { kind: 'editor'; original?: Essay }
  | { kind: 'practice'; essay: Essay; stage: Stage }
type Overlay = 'about' | 'backup' | { restore: BackupV1 } | null
const repo = 'https://github.com/vesper751/KouMo'
const errorText = (e: unknown) => (e instanceof Error ? e.message : '操作未完成，请重试。')
const words = (e: Essay) =>
  e.sentences.reduce((n, s) => n + (plain(s.enMarked).match(/[a-z]+(?:[’'-][a-z]+)*/gi)?.length ?? 0), 0)

function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (typeof d.showModal === 'function') d.showModal()
    else d.setAttribute('open', '')
    return () => {
      if (d.open && typeof d.close === 'function') d.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="dialog-inner">
        <div className="dialoghead">
          <h2 id="modal-title">{title}</h2>
          <button className="icon" aria-label="关闭" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

function TagFilter({
  tags,
  value,
  onChange,
}: {
  tags: string[]
  value: string
  onChange: (next: string) => void
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="tag-dropdown" ref={wrapRef}>
      <button
        type="button"
        className={'tag-trigger ' + (value ? 'active' : '')}
        aria-label="筛选标签"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{value || '全部标签'}</span>
        <ChevronDown className={'tag-chevron ' + (open ? 'open' : '')} />
      </button>
      {open && (
        <div className="tag-menu" role="listbox" aria-label="标签列表">
          <button
            type="button"
            role="option"
            aria-selected={value === ''}
            className={'tag-option ' + (value === '' ? 'selected' : '')}
            onClick={() => {
              onChange('')
              setOpen(false)
            }}
          >
            <span>全部标签</span>
            {value === '' && <Check size={14} />}
          </button>
          {tags.map((t) => (
            <button
              type="button"
              key={t}
              role="option"
              aria-selected={value === t}
              className={'tag-option ' + (value === t ? 'selected' : '')}
              onClick={() => {
                onChange(t)
                setOpen(false)
              }}
            >
              <span>{t}</span>
              {value === t && <Check size={14} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function LibraryView({
  data,
  create,
  open,
}: {
  data: Library
  create: () => void
  open: (id: string) => void
}) {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('')
  const [due, setDue] = useState(false)
  const tags = [...new Set(data.essays.flatMap((e) => e.tags))]
  const catalog = data.essays.map((essay) => ({ essay, p: progressOf(essay, data.rounds) }))
  const dueCount = catalog.filter((c) => c.p.dueToday).length
  const totalSentences = data.essays.reduce((sum, e) => sum + e.sentences.length, 0)
  const needle = query.trim().toLowerCase()
  const filtered = catalog.filter(
    ({ essay, p }) =>
      (!due || p.dueToday) &&
      (!tag || essay.tags.includes(tag)) &&
      [essay.title, ...essay.tags, ...essay.sentences.flatMap((s) => [plain(s.enMarked), s.zh])].some(
        (s) => s.toLowerCase().includes(needle),
      ),
  )
  return (
    <main className="page">
      <div className="library-head">
        <div>
          <h1>文库</h1>
          <p className="library-summary">
            <span>共 {catalog.length} 篇范文</span>
            <span className="sep">·</span>
            <span>{totalSentences} 句</span>
            <span className="sep">·</span>
            {dueCount > 0 ? (
              <span className="summary-due">今日待温习 {dueCount} 篇</span>
            ) : (
              <span>指尖叩键，墨香成诵</span>
            )}
          </p>
        </div>
        <button className="primary" onClick={create}>
          <Plus />
          导入范文
        </button>
      </div>

      <div className="catalogbar">
        <div className="segmented" role="group" aria-label="文库筛选">
          <button aria-pressed={!due} onClick={() => setDue(false)}>
            全部范文 <small>{catalog.length}</small>
          </button>
          <button aria-pressed={due} onClick={() => setDue(true)}>
            今日待温习 <small>{dueCount}</small>
          </button>
        </div>

        <div className="filters">
          <div className="search-box">
            <Search />
            <input
              aria-label="搜索文库"
              placeholder="搜索标题、正文或译文"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                aria-label="清除搜索"
                onClick={() => setQuery('')}
              >
                <X size={13} />
              </button>
            )}
          </div>
          <TagFilter tags={tags} value={tag} onChange={setTag} />
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="shelf">
          {filtered.map(({ essay, p }) => {
            const firstSentence = essay.sentences[0]
            return (
              <article key={essay.id} className="essay-card">
                <div className="essay-progress-bar" aria-hidden="true">
                  <div className="essay-progress-fill" style={{ width: p.masteryPercent + '%' }} />
                </div>
                <button
                  className="essay-card-body"
                  onClick={() => open(essay.id)}
                  aria-label={'阅读 ' + essay.title}
                >
                  <div className="essay-top-row">
                    <div className="tags">
                      {essay.tags.length > 0 ? (
                        essay.tags.map((t) => (
                          <span key={t} className="tag-chip">
                            {t}
                          </span>
                        ))
                      ) : (
                        <span className="tag-chip">未分类</span>
                      )}
                    </div>
                    <div className="essay-status-badges">
                      {p.dueToday && <span className="due-pill">待温习</span>}
                      <span className={'stage-pill ' + (p.highestPassed ? 'passed' : '')}>
                        {p.highestPassed ? '已通 · ' + stages[p.highestPassed] : p.lastPracticedAt ? '已练习' : '未启程'}
                      </span>
                    </div>
                  </div>

                  <div className="essay-title-row">
                    <h2>{essay.title}</h2>
                    <ArrowUpRight className="card-arrow" aria-hidden="true" />
                  </div>

                  {firstSentence && (
                    <>
                      <p className="essay-excerpt-en" lang="en">
                        {plain(firstSentence.enMarked)}
                      </p>
                      {firstSentence.zh && <p className="essay-excerpt-zh">{firstSentence.zh}</p>}
                    </>
                  )}
                </button>

                <div className="essay-card-foot">
                  <div className="foot-metrics">
                    <span
                      className="stage-dots"
                      title={
                        '五阶进度：' +
                        stageNums
                          .map((n) => stages[n] + (p.passedStages.includes(n) ? '已通关' : p.attemptedStages.includes(n) ? '已练习' : '未练习'))
                          .join(' · ')
                      }
                    >
                      {stageNums.map((n) => (
                        <span
                          key={n}
                          className={'stage-dot ' + (p.passedStages.includes(n) ? 'done' : p.attemptedStages.includes(n) ? 'attempted' : '')}
                        />
                      ))}
                    </span>
                    <span className="mastery-text">掌握 {p.masteryPercent}%</span>
                    <span>
                      {essay.sentences.length} 句 · {words(essay)} 词
                    </span>
                  </div>
                  <span>
                    {p.lastPracticedAt
                      ? new Date(p.lastPracticedAt).toLocaleDateString('zh-CN')
                      : '尚未练习'}
                  </span>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="empty">
          <div className="empty-icon">
            <BookOpen size={20} />
          </div>
          <h2>
            {due ? '今天没有待温习的范文' : data.essays.length ? '没有找到匹配的范文' : '文库还是空的'}
          </h2>
          <p>
            {due
              ? '当前所有范文都在记忆保持期内，可以挑一篇继续进阶练习。'
              : data.essays.length
                ? '试试调整关键词或切换标签筛选。'
                : '粘贴一篇你正在背诵的英语范文，开始从摹墨到脱稿的练习。'}
          </p>
          <button
            className={!data.essays.length ? 'primary' : ''}
            onClick={() => {
              if (!data.essays.length) create()
              else {
                setDue(false)
                setQuery('')
                setTag('')
              }
            }}
          >
            {data.essays.length ? '查看全部范文' : '导入第一篇范文'}
            <ArrowRight />
          </button>
        </div>
      )}
    </main>
  )
}

export function App() {
  const [data, setData] = useState<Library>()
  const [page, setPage] = useState<Page>({ kind: 'library' })
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showZh, setShowZh] = useState(true)
  const [speakingId, setSpeakingId] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const speakTimer = useRef<number | undefined>(undefined)
  const theme = data?.settings.theme ?? cachedSettings().theme

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'night' ? '#121315' : '#F6F4EF')
  }, [theme])

  useEffect(() => {
    let live = true
    const refresh = () => {
      void readLibrary()
        .then((s) => {
          if (live) setData(s)
        })
        .catch((e) => {
          if (live) setError(errorText(e))
        })
    }
    refresh()
    const stop = listenLibraryChange(refresh)
    return () => {
      live = false
      stop()
    }
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page.kind])

  useEffect(() => {
    return () => {
      if (speakTimer.current) window.clearTimeout(speakTimer.current)
    }
  }, [])

  const home = () => {
    setPage({ kind: 'library' })
    setError('')
  }
  const modal = (o: Overlay) => {
    setError('')
    setOverlay(o)
  }
  async function run(task: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await task()
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  const essay = page.kind === 'reader' ? data?.essays.find((e) => e.id === page.id) : undefined
  const essayProgress = essay && data ? progressOf(essay, data.rounds) : undefined
  const banner = error && (
    <p className="error" role="alert">
      {error}
    </p>
  )

  if (page.kind === 'practice' && data) {
    return <Workspace essay={page.essay} initial={page.stage} settings={data.settings}
      save={async (round) => setData(await recordPracticeRound(round))}
      change={async (patch) => setData(await updateSettings(patch))}
      back={() => setPage({kind:'reader', id:page.essay.id})}/>
  }

  return (
    <div className="app">
      <header>
        <div className="nav">
          <button
            type="button"
            className="brand-btn"
            onClick={home}
            aria-label="返回叩墨文库"
          >
            <img
              className="brand-seal"
              src={import.meta.env.BASE_URL + 'seal.svg'}
              width="28"
              height="28"
              alt=""
            />
            <span className="brand-wordmark">
              <strong>叩墨</strong>
              <span>KouMo</span>
            </span>
          </button>

          <nav className="nav-tools" aria-label="应用工具">
            <button className="ghost" onClick={() => modal('backup')} disabled={!data}>
              <Database />
              <span>数据备份</span>
            </button>
            <span className="nav-divider" aria-hidden="true" />
            <button
              className="icon"
              title={theme === 'paper' ? '切换到松烟夜读' : '切换到宣纸素笺'}
              aria-label={theme === 'paper' ? '切换到松烟夜读' : '切换到宣纸素笺'}
              disabled={!data || busy}
              onClick={() =>
                void run(async () => setData(await setTheme(theme === 'paper' ? 'night' : 'paper')))
              }
            >
              {theme === 'paper' ? <Moon /> : <Sun />}
            </button>
            <button
              className="icon"
              title="关于叩墨"
              aria-label="关于叩墨"
              onClick={() => modal('about')}
            >
              <CircleHelp />
            </button>
          </nav>
        </div>
      </header>

      {!overlay && banner}

      {!data ? (
        <main className="page">
          <div className="library-head">
            <h1>文库</h1>
          </div>
          {error ? (
            <button onClick={() => void run(async () => setData(await readLibrary()))}>
              重新打开文库
            </button>
          ) : (
            <p className="library-summary">正在读取本地文库…</p>
          )}
        </main>
      ) : page.kind === 'editor' ? (
        <Editor
          original={page.original}
          onClose={home}
          onRestore={(b) => modal({ restore: b })}
          onSave={async (draft) => {
            setData(await saveEssay(draft, page.original))
            home()
            setMessage('已保存《' + draft.title + '》。')
          }}
        />
      ) : page.kind === 'reader' && essay ? (
        <main className="page reader">
          <div className="page-topbar">
            <button className="ghost back-btn" onClick={home}>
              <ArrowLeft />
              返回文库
            </button>
            <div className="toolbar-group">
              <button aria-pressed={showZh} onClick={() => setShowZh(!showZh)}>
                {showZh && <Check />}
                中文译文
              </button>
              <button onClick={() => setPage({ kind: 'editor', original: essay })}>
                <Pencil />
                编辑
              </button>
              <button
                onClick={() =>
                  downloadJson(essay.title, {
                    format: 'koumo-essay',
                    schemaVersion: 1,
                    title: essay.title,
                    tags: essay.tags,
                    sentences: essay.sentences.map(({ enMarked, zh }) => ({ enMarked, zh })),
                  })
                }
              >
                <ArrowDownToLine />
                导出
              </button>
              <button
                className="danger"
                onClick={async () => {
                  if (await confirmAction('删除《' + essay.title + '》及其练习记录？'))
                    void run(async () => {
                      setData(await deleteEssay(essay))
                      home()
                      setMessage('范文已删除。')
                    })
                }}
              >
                <Trash2 />
                删除
              </button>
            </div>
          </div>

          <article className="reader-sheet">
            <div className="reader-header">
              <div className="tags">
                {essay.tags.map((t) => (
                  <span key={t} className="tag-chip">
                    {t}
                  </span>
                ))}
                {essayProgress && (
                  <span className={'stage-pill ' + (essayProgress.highestPassed ? 'passed' : '')}>
                    {essayProgress.highestPassed
                      ? '已通 · ' + stages[essayProgress.highestPassed]
                      : '掌握 ' + essayProgress.masteryPercent + '%'}
                  </span>
                )}
              </div>
              <h1>{essay.title}</h1>
              <div className="reader-meta">
                <span>{essay.sentences.length} 句</span>
                <span>·</span>
                <span>{words(essay)} 词</span>
                {essayProgress?.lastPracticedAt && (
                  <>
                    <span>·</span>
                    <span>
                      上次练习 {new Date(essayProgress.lastPracticedAt).toLocaleDateString('zh-CN')}
                    </span>
                  </>
                )}
              </div>
            </div>

            <Entry
              attempted={essayProgress?.attemptedStages ?? []}
              dictationAccuracy={essayProgress?.dictationAccuracy ?? null}
              passed={essayProgress?.passedStages ?? []}
              start={(stage) => setPage({ kind: 'practice', essay, stage })}
            />
            <div className="reader-list">
              {essay.sentences.map((s, i) => (
                <section key={s.id} className="readingline">
                  <span className="readingline-num">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <p lang="en">
                      {s.enMarked.split('**').map((part, j) => (j % 2 ? <mark key={j}>{part}</mark> : part))}
                    </p>
                    {showZh && s.zh && <p className="translation">{s.zh}</p>}
                  </div>
                  <button
                    className={'icon speak-btn ' + (speakingId === s.id ? 'speaking' : '')}
                    title={'朗读第 ' + (i + 1) + ' 句'}
                    aria-label={'朗读第 ' + (i + 1) + ' 句'}
                    onClick={() => {
                      speakSentence(s.enMarked, data.settings)
                      setSpeakingId(s.id)
                      if (speakTimer.current) window.clearTimeout(speakTimer.current)
                      speakTimer.current = window.setTimeout(() => setSpeakingId(''), 1800)
                    }}
                  >
                    <Volume2 />
                  </button>
                </section>
              ))}
            </div>
          </article>
        </main>
      ) : (
        <LibraryView
          data={data}
          create={() => {
            setMessage('')
            setPage({ kind: 'editor' })
          }}
          open={(id) => {
            setMessage('')
            setPage({ kind: 'reader', id })
          }}
        />
      )}

      <footer>
        <div>叩墨 (KouMo) · Crafted by Vesper · MIT Open Source</div>
        <a href={repo} target="_blank" rel="noreferrer">
          <Github size={14} />
          GitHub 开源仓库
        </a>
      </footer>

      {message && (
        <div className="toast" role="status">
          <span>{message}</span>
          <button className="icon" aria-label="关闭提示" onClick={() => setMessage('')}>
            <X size={14} />
          </button>
        </div>
      )}

      {overlay && (
        <Modal
          title={overlay === 'about' ? '关于叩墨' : overlay === 'backup' ? '数据备份' : '恢复整个文库'}
          close={() => {
            if (!busy) modal(null)
          }}
        >
          {overlay === 'about' ? (
            <>
              <div className="about-brand">
                <img src={import.meta.env.BASE_URL + 'seal.svg'} width="42" height="42" alt="" />
                <div>
                  <strong>叩墨 · KouMo</strong>
                  <span>指尖叩键，墨香成诵</span>
                </div>
              </div>
              <p>一款面向英语范文背诵的层层递进打字记忆工具。数据完全保存在你的本地设备中，可随时导出备份。</p>
              <div className="about-stages" aria-label="五阶背诵路径">
                <b>摹墨</b>
                <span>→</span>
                <b>留白</b>
                <span>→</span>
                <b>引墨</b>
                <span>→</span>
                <b>译境</b>
                <span>→</span>
                <b>脱稿</b>
              </div>
              <div className="about-links">
                <span>Crafted by Vesper · MIT License</span>
                <a href={repo} target="_blank" rel="noreferrer">
                  <Github size={14} />
                  GitHub 仓库
                </a>
              </div>
            </>
          ) : overlay === 'backup' ? (
            <>
              <p>将全部范文、练习记录与主题偏好打包为 JSON 文件，方便本地存档或迁移到另一台设备。</p>
              <div className="actions" style={{ marginTop: 18 }}>
                <button
                  disabled={busy}
                  className="primary"
                  onClick={() =>
                    void run(async () => {
                      const b = await makeBackup()
                      downloadJson('KouMo-' + b.exportedAt.slice(0, 10), b)
                    })
                  }
                >
                  <ArrowDownToLine />
                  导出完整备份
                </button>
                <button disabled={busy} onClick={() => file.current?.click()}>
                  <FileUp />
                  选择备份文件
                </button>
              </div>
              <input
                ref={file}
                hidden
                type="file"
                accept=".json"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (f)
                    void run(async () => {
                      const b = decode(await f.text())
                      if (b.format !== 'koumo-backup')
                        throw new Error('这是单篇范文，请从「导入范文」打开。')
                      modal({ restore: b })
                    })
                }}
              />
            </>
          ) : (
            <>
              <p>
                备份含 {overlay.restore.essays.length} 篇范文、{overlay.restore.rounds.length}{' '}
                轮练习。恢复后将替换本机当前的 {data?.essays.length ?? 0} 篇范文、练习记录及偏好。
              </p>
              <div className="actions" style={{ marginTop: 18 }}>
                <button
                  disabled={busy}
                  className="primary"
                  onClick={() =>
                    void run(async () => {
                      setData(await restoreBackup(overlay.restore))
                      home()
                      modal(null)
                      setMessage('文库和偏好已恢复。')
                    })
                  }
                >
                  确认替换并恢复
                </button>
                <button disabled={busy} onClick={() => modal(null)}>
                  取消
                </button>
              </div>
            </>
          )}
          {banner}
        </Modal>
      )}
    </div>
  )
}
