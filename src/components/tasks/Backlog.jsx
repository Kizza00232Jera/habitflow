import { useEffect, useState } from 'react'
import { addDays, format } from 'date-fns'
import { db } from '../../db/habitflowDB'
import { useTaskStore } from '../../store/taskStore'
import { toDateString } from '../../utils/dateUtils'
import BottomSheet from '../ui/BottomSheet'

export default function Backlog({ open, onClose, onRestore }) {
  const [backlogTasks, setBacklogTasks] = useState([])
  const [restoreTask, setRestoreTask] = useState(null)

  const today = new Date()
  const nextDays = Array.from({ length: 14 }, (_, i) => addDays(today, i))

  useEffect(() => {
    if (open) loadBacklog()
  }, [open])

  async function loadBacklog() {
    const tasks = await db.tasks.where('date').equals('').toArray()
    setBacklogTasks(tasks)
  }

  async function handleDelete(id) {
    await useTaskStore.getState().deleteTask(id)
    await loadBacklog()
  }

  async function handleRestoreToDate(taskId, dateStr) {
    await useTaskStore.getState().restoreFromBacklog(taskId, dateStr)
    setRestoreTask(null)
    await loadBacklog()
  }

  return (
    <>
      <BottomSheet open={open && !restoreTask} onClose={onClose} title="Unscheduled">
        {backlogTasks.length === 0 ? (
          <p className="text-text-tertiary text-sm font-body italic py-4 text-center">
            No unscheduled tasks.
          </p>
        ) : (
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {backlogTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between bg-bg-elevated rounded-lg px-3 py-2.5"
              >
                <span className="text-xs font-body text-text-primary flex-1 mr-2 truncate">
                  {task.text}
                </span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setRestoreTask(task)}
                    className="text-[10px] font-body text-accent bg-accent/10 px-2 py-1 rounded active:scale-95 transition-transform duration-100"
                  >
                    Schedule
                  </button>
                  <button
                    onClick={() => handleDelete(task.id)}
                    className="text-[10px] font-body text-accent-pink bg-accent-pink/10 px-2 py-1 rounded active:scale-95 transition-transform duration-100"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </BottomSheet>

      {/* Day picker for restore */}
      <BottomSheet
        open={!!restoreTask}
        onClose={() => setRestoreTask(null)}
        title={`Schedule: ${restoreTask?.text || ''}`}
      >
        <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
          {nextDays.map((day) => {
            const dateStr = toDateString(day)
            const isToday = dateStr === toDateString(today)
            return (
              <button
                key={dateStr}
                onClick={() => handleRestoreToDate(restoreTask.id, dateStr)}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-bg-elevated active:scale-[0.98] transition-all duration-150"
              >
                <span className="text-xs font-body font-medium text-text-primary">
                  {format(day, 'EEEE')}
                </span>
                <span className={`text-[10px] font-mono ${isToday ? 'text-accent' : 'text-text-tertiary'}`}>
                  {format(day, 'MMM d')}{isToday ? ' (today)' : ''}
                </span>
              </button>
            )
          })}
        </div>
      </BottomSheet>
    </>
  )
}
