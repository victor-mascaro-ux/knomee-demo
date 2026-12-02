/* What it takes to run this flow in the real dashboard (buildTasks.ts), as
 * five pieces of work in order: each a title, what it gets you, and who
 * does it. The open piece shows its tasks below as short cards, a row per
 * team; a card opens what it involves, with links to the steps where it
 * shows (one closes the modal and goes to that step of the demo). Open
 * decisions are dashed. The design system's modal: coloured header, a
 * centred card.
 *
 * Keys stay in the modal: the demo steps on the arrow keys, and must not
 * while this is open.
 */

import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { CloseIcon } from '../components/icons'
import { OWNERS, STEP_SHORT, STREAMS, TASKS, type StreamId, type Task } from './buildTasks'
import { useLeave } from './motion'
import { stepIndex } from './steps'

const ownersOf = (tasks: Task[]) => OWNERS.filter((o) => tasks.some((t) => t.owner === o.id))

function Detail({ task, onStep }: { task: Task | null; onStep: (i: number) => void }) {
  if (!task) return <p className="ad-plan-hint">Click a task to see what it involves.</p>
  const owner = OWNERS.find((o) => o.id === task.owner)
  return (
    <div className="ad-plan-open" key={task.owner + task.title}>
      <span className="ad-plan-head">
        <span className={`ad-plan-owner is-${task.owner}`}>{owner?.label}</span>
        <b>{task.title}</b>
        {task.decide && <span className="ad-plan-tag">To decide</span>}
      </span>
      <p>{task.detail}</p>
      <span className="ad-task-steps">
        {task.steps.length === 0 ? (
          <span className="ad-task-step is-all">Every step</span>
        ) : (
          task.steps.map((s) => (
            <button key={s} className="ad-task-step" type="button" onClick={() => onStep(stepIndex(s))}>
              {STEP_SHORT[s]}
            </button>
          ))
        )}
      </span>
    </div>
  )
}

export default function TasksModal({ onClose, onGoto }: { onClose: () => void; onGoto: (i: number) => void }) {
  const [stream, setStream] = useState<StreamId>(STREAMS[0].id)
  const [open, setOpen] = useState<Task | null>(null)
  const [leaving, leave] = useLeave()
  const close = () => leave(onClose)
  const goStep = (i: number) =>
    leave(() => {
      onClose()
      onGoto(i)
    })
  const card = useRef<HTMLDivElement>(null)
  useEffect(() => {
    card.current?.focus({ preventScroll: true })
  }, [])

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close()
    e.stopPropagation()
  }
  const tasks = TASKS.filter((t) => t.stream === stream)

  return (
    <div className={`modal-backdrop ad-tasks-backdrop${leaving ? ' ad-leaving' : ''}`} onClick={close} onKeyDown={onKey}>
      <div
        className={`modal ad-tasks-modal${leaving ? ' ad-leaving' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ad-tasks-title"
        tabIndex={-1}
        ref={card}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title" id="ad-tasks-title">
            Implementation Tasks
          </h2>
          <button className="modal-close" type="button" aria-label="Close" onClick={close}>
            <CloseIcon />
          </button>
        </div>
        <div className="modal-body ad-tasks-body">
          <p className="ad-tasks-intro">Five pieces of work, in order.</p>
          <div className="ad-work" role="tablist" aria-label="The work">
            {STREAMS.map((s, i) => {
              const on = s.id === stream
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  className={`ad-work-tile${on ? ' is-on' : ''}`}
                  onClick={() => {
                    setStream(s.id)
                    setOpen(null)
                  }}
                >
                  <span className="ad-work-n">{i + 1}</span>
                  <b>{s.title}</b>
                  <span className="ad-work-out">{s.outcome}</span>
                  <span className="ad-work-who">
                    {ownersOf(TASKS.filter((t) => t.stream === s.id)).map((o) => (
                      <span key={o.id} className={`ad-plan-owner is-${o.id}`}>
                        {o.label}
                      </span>
                    ))}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="ad-work-panel" role="tabpanel" key={stream}>
            {ownersOf(tasks).map((o) => (
              <div key={o.id} className="ad-work-row">
                <span className={`ad-plan-owner is-${o.id}`}>{o.label}</span>
                <span className="ad-work-tasks">
                  {tasks
                    .filter((t) => t.owner === o.id)
                    .sort((a, b) => Number(!!b.decide) - Number(!!a.decide))
                    .map((t) => (
                      <button
                        key={t.title}
                        type="button"
                        className={`ad-plan-task${t.decide ? ' is-decide' : ''}${open === t ? ' is-on' : ''}`}
                        aria-pressed={open === t}
                        onClick={() => setOpen(open === t ? null : t)}
                      >
                        {t.short}
                      </button>
                    ))}
                </span>
              </div>
            ))}
            <div className="ad-work-detail" aria-live="polite">
              <Detail task={open} onStep={goStep} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
