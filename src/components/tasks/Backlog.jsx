import { useEffect, useState } from 'react'
import { db } from '../../db/habitflowDB'
import { useTaskStore } from '../../store/taskStore'
import BottomSheet from '../ui/BottomSheet'

export default function Backlog({ open, onClose, onRestore }) {
  const [backlogTasks, setBacklogTasks] = useState([])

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

  async function handleRestore(id) {
    onRestore?.(id)
    onClose()
  }

  return (
    <BottomSheet open={open} onClose={onClose} title="Unscheduled">
      {backlogTasks.length === 0 ? (
        <p className="text-text-tertiary text-sm font-body italic py-4 text-center">
          Unscheduled is empty.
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
                  onClick={() => handleRestore(task.id)}
                  className="text-[10px] font-body text-accent bg-accent/10 px-2 py-1 rounded active:scale-95 transition-transform duration-100"
                >
                  Restore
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
  )
}
