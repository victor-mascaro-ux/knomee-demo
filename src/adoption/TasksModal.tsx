/* The tasks it takes to run this flow in the real dashboard, by who does
 * them (buildTasks.ts). The design system's modal: coloured header, a
 * centred card. Tabs pick an owner, All shows every group. A task's steps
 * are links: one closes the modal and goes to that step of the demo.
 *
 * Keys stay in the modal: the demo steps on the arrow keys, and must not
 * while this is open.
 */

import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { CloseIcon } from '../components/icons'
import { useSlideIndicator } from '../useSlideIndicator'
import { OWNERS, STEP_SHORT, TASKS, type Owner, type Task } from './buildTasks'
import { useLeave } from './motion'
import { stepIndex } from './steps'

type Tab = Owner | 'all'

function TaskList({ tasks, onStep }: { tasks: Task[]; onStep: (i: number) => void }) {
  return (
    <ul className="ad-tasks-list">
      {tasks.map((t) => (
        <li key={t.title} className="ad-task">
          <b>{t.title}</b>
          <p>{t.detail}</p>
          <span className="ad-task-steps">
            {t.steps.length === 0 ? (
              <span className="ad-task-step is-all">Whole flow</span>
            ) : (
              t.steps.map((s) => (
                <button key={s} className="ad-task-step" type="button" onClick={() => onStep(stepIndex(s))}>
                  {STEP_SHORT[s]}
                </button>
              ))
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}

export default function TasksModal({ onClose, onGoto }: { onClose: () => void; onGoto: (i: number) => void }) {
  const [tab, setTab] = useState<Tab>('all')
  const ind = useSlideIndicator(tab)
  const [leaving, leave] = useLeave()
  const close = () => leave(onClose)
  const goStep = (i: number) => leave(() => {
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
  const tabs: { id: Tab; label: string; n: number }[] = [
    { id: 'all', label: 'All', n: TASKS.length },
    ...OWNERS.map((o) => ({ id: o.id, label: o.label, n: TASKS.filter((t) => t.owner === o.id).length })),
  ]
  const owner = OWNERS.find((o) => o.id === tab)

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
            Everything it takes to run this flow in the dashboard, by who does it. Click a step to see it.
          </p>
          <div className="invite-channels slide-nav ad-tasks-tabs" role="tablist" aria-label="Who does it" ref={ind.ref}>
            {ind.box && (
              <span
                className="slide-ind slide-ind-underline"
                style={{ transform: `translateX(${ind.box.left}px)`, width: ind.box.width }}
              />
            )}
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                data-active={tab === t.id}
                className={`invite-channel${tab === t.id ? ' is-on' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
                <span className="ad-tasks-n">{t.n}</span>
              </button>
            ))}
          </div>
          {/* Keyed by tab: a new tab starts at the top of its list. */}
          <div className="ad-tasks-scroll" role="tabpanel" key={tab}>
            {owner ? (
              <>
                <p className="ad-tasks-who">{owner.who}</p>
                <TaskList tasks={TASKS.filter((t) => t.owner === owner.id)} onStep={goStep} />
              </>
            ) : (
              OWNERS.map((o) => (
                <section key={o.id} className="ad-tasks-group">
                  <h3>
                    {o.label}
                    <span className="ad-tasks-n">{TASKS.filter((t) => t.owner === o.id).length}</span>
                  </h3>
                  <p className="ad-tasks-who">{o.who}</p>
                  <TaskList tasks={TASKS.filter((t) => t.owner === o.id)} onStep={goStep} />
                </section>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
