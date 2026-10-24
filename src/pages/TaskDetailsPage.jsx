
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, MessageCircle, Send, Pencil } from 'lucide-react'
import Button from '../components/ui/Button'
import TaskFormModal from '../features/tasks/components/TaskFormModal'
import { useWorkspaceStore } from '../store/workspaceStore'
import { STATUS_LABELS, PRIORITY_LABELS, TASK_STATUSES } from '../utils/workspace'

export default function TaskDetailsPage() {
  const { taskId } = useParams()
  const navigate = useNavigate()

  const task = useWorkspaceStore((state) =>
    state.tasks.find((item) => item.id === taskId),
  )
  const projects = useWorkspaceStore((state) => state.projects)
  const addComment = useWorkspaceStore((state) => state.addComment)
  const setTaskStatus = useWorkspaceStore((state) => state.setTaskStatus)

  const [comment, setComment] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [commentError, setCommentError] = useState('')

  if (!task) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#eaeae4] bg-white p-8 text-center">
        <h1 className="text-xl font-semibold text-[#303129]">Task not found</h1>
        <p className="mt-2 text-sm text-[#85867d]">
          This task may have been deleted or the link may be incorrect.
        </p>
        <Button className="mt-5" onClick={() => navigate('/tasks')}>
          Back to tasks
        </Button>
      </div>
    )
  }

  const project = projects.find((item) => item.id === task.projectId)

  function handleCommentSubmit(event) {
    event.preventDefault()
    if (!comment.trim()) {
      setCommentError('Please write a comment first.')
      return
    }

    addComment(task.id, comment.trim())
    setComment('')
    setCommentError('')
  }

  const fieldClass =
    'rounded-xl border border-[#e7e7df] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#81936d]'

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link to="/tasks" className="inline-flex items-center gap-2 text-sm font-medium text-[#73746c] hover:text-[#303129]">
        <ArrowLeft size={16} /> Back to My Tasks
      </Link>

      <section className="rounded-2xl border border-[#eaeae4] bg-white p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#85867d]">Task details</p>
            <h1 className={`mt-2 break-words text-2xl font-semibold tracking-tight text-[#303129] sm:text-3xl ${task.status === 'done' ? 'line-through opacity-60' : ''}`}>
              {task.title}
            </h1>
            {project && <p className="mt-2 text-sm text-[#85867d]">Project: {project.name}</p>}
          </div>
          <Button variant="secondary" onClick={() => setModalOpen(true)}>
            <Pencil size={15} /> Edit task
          </Button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-[#f7f7f3] p-4">
            <label htmlFor="detail-status" className="text-xs font-medium text-[#85867d]">Status</label>
            <select id="detail-status" value={task.status} onChange={(event) => setTaskStatus(task.id, event.target.value)} className={`${fieldClass} mt-2 w-full`}>
              {TASK_STATUSES.map((status) => (
                <option key={status} value={status}>{STATUS_LABELS[status]}</option>
              ))}
            </select>
          </div>

          <div className="rounded-xl bg-[#f7f7f3] p-4">
            <p className="text-xs font-medium text-[#85867d]">Priority</p>
            <p className="mt-2 font-semibold text-[#303129]">{PRIORITY_LABELS[task.priority] ?? task.priority}</p>
          </div>

          <div className="rounded-xl bg-[#f7f7f3] p-4">
            <p className="text-xs font-medium text-[#85867d]">Due date</p>
            <p className="mt-2 flex items-center gap-2 font-medium text-[#303129]">
              <CalendarDays size={16} />
              {task.dueDate || 'No due date set'}
            </p>
          </div>

          <div className="rounded-xl bg-[#f7f7f3] p-4">
            <p className="text-xs font-medium text-[#85867d]">Assignee</p>
            <p className="mt-2 font-medium text-[#303129]">{task.assignee || 'Unassigned'}</p>
          </div>
        </div>

        <div className="mt-6">
          <h2 className="font-semibold text-[#303129]">Description</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-[#73746c]">
            {task.description || 'No description has been added yet.'}
          </p>
        </div>

        {(task.labels ?? []).length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-[#303129]">Labels</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {task.labels.map((label) => (
                <span key={label} className="rounded-lg bg-[#f2f2ec] px-3 py-1.5 text-xs text-[#626357]">{label}</span>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-[#eaeae4] bg-white p-5 sm:p-8">
        <div className="flex items-center gap-2">
          <MessageCircle size={18} className="text-[#73746c]" />
          <h2 className="text-lg font-semibold text-[#303129]">
            Comments ({task.comments?.length ?? 0})
          </h2>
        </div>

        <form onSubmit={handleCommentSubmit} className="mt-5">
          <label htmlFor="task-comment" className="text-sm font-medium text-[#414239]">
            Add a comment
          </label>
          <textarea
            id="task-comment"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            maxLength={1000}
            rows={3}
            placeholder="Share an update or leave a note..."
            className={`${fieldClass} mt-2 w-full resize-y`}
          />
          {commentError && <p role="alert" className="mt-2 text-sm text-red-600">{commentError}</p>}
          <div className="mt-3 flex justify-end">
            <Button type="submit"><Send size={14} /> Post comment</Button>
          </div>
        </form>

        <div className="mt-6 space-y-4">
          {!task.comments?.length ? (
            <p className="rounded-xl bg-[#f7f7f3] p-4 text-sm text-[#85867d]">
              No comments yet. Start the conversation.
            </p>
          ) : (
            [...task.comments].reverse().map((item) => (
              <article key={item.id} className="rounded-xl bg-[#f7f7f3] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#303129]">{item.author || 'Zeeshan'}</p>
                  <time className="text-xs text-[#85867d]">
                    {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}
                  </time>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#626357]">{item.body}</p>
              </article>
            ))
          )}
        </div>
      </section>

      <TaskFormModal open={modalOpen} task={task} onClose={() => setModalOpen(false)} />
    </div>
  )
}
