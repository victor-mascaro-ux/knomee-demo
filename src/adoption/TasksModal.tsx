/* What it takes to run this flow in the real dashboard (buildTasks.ts), as a
 * board: a row per team, a column per part of the story, left to right in
 * the order the flow needs them. Each task is a short card; clicking one
 * opens what it involves at the foot, with links to the steps where it
 * shows (one closes the modal and goes to that step of the demo). Open
 * decisions are dashed. The design system's modal: coloured header, a
 * centred card.
 *
 * Keys stay in the modal: the demo steps on the arrow keys, and must not
 * while this is open.
 */

import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { CloseIcon } from '../components/icons'
import { ACTS, OWNERS, STEP_SHORT, TASKS, actOf, type Task } from './buildTasks'
import { useLeave } from './motion'
import { stepIndex } from './steps'

function Detail({ task, onStep }: { task: Task | null; onStep: (i: number) => void }) {
  if (!task) return <p className="ad-plan-hint">Click a task to see what it involves and where it shows in the demo.</p>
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
          <p className="ad-tasks-intro">
            Who does what, in the order the flow needs it.
            <span className="ad-plan-key">
              <span className="ad-plan-task is-decide" aria-hidden="true" />
              Still to decide
            </span>
          </p>
          <div className="ad-plan-scroll">
            <table className="ad-plan">
              <thead>
                <tr>
                  <td />
                  {ACTS.map((a) => (
                    <th key={a.id} scope="col" className={a.id === 'all' ? 'is-all' : undefined}>
                      <b>{a.label}</b>
                      <span>{a.when}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {OWNERS.map((o) => (
                  <tr key={o.id}>
                    <th scope="row">
                      <span className={`ad-plan-owner is-${o.id}`}>{o.label}</span>
                      <span className="ad-plan-role">{o.role}</span>
                    </th>
                    {ACTS.map((a) => (
                      <td key={a.id} className={a.id === 'all' ? 'is-all' : undefined}>
                        {TASKS.filter((t) => t.owner === o.id && actOf(t) === a.id).map((t) => (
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
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ad-plan-detail" aria-live="polite">
            <Detail task={open} onStep={goStep} />
          </div>
        </div>
      </div>
    </div>
  )
}
