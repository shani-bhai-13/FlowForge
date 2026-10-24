import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, CheckSquare, Command, FolderKanban, Search, X, Clock3 } from 'lucide-react'
import { useWorkspaceStore } from '../../store/workspaceStore'

export default function GlobalSearch() {
  const navigate = useNavigate()
  const tasks = useWorkspaceStore((state) => state.tasks)
  const projects = useWorkspaceStore((state) => state.projects)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef(null)
  const inputRef = useRef(null)

  function closeSearch() {
    setOpen(false)
    setQuery('')
    setActiveIndex(0)
  }

  useEffect(() => {
    const openSearch = () => setOpen(true)
    const onKeyDown = (event) => {
      const target = event.target
      const typing = target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen(true)
      } else if (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault()
        setOpen(true)
      } else if (event.key === 'Escape') {
        setOpen(false)
      }
    }
    const onPointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false)
    }
    window.addEventListener('flowforge:open-search', openSearch)
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('flowforge:open-search', openSearch)
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [])

  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus())
  }, [open])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const taskResults = (tasks || []).filter((task) => [task.title, task.description, task.status, task.priority, ...(task.labels || [])].filter(Boolean).join(' ').toLowerCase().includes(q)).map((task) => {
      const project = (projects || []).find((item) => item.id === task.projectId)
      return { id: `task-${task.id}`, type: 'task', title: task.title || 'Untitled task', subtitle: `${project?.name || 'No project'} · ${(task.status || 'todo').replace('-', ' ')}`, href: `/tasks/${task.id}` }
    })
    const projectResults = (projects || []).filter((project) => [project.name, project.description, project.owner].filter(Boolean).join(' ').toLowerCase().includes(q)).map((project) => ({ id: `project-${project.id}`, type: 'project', title: project.name || 'Untitled project', subtitle: project.description || 'Project workspace', href: '/projects' }))
    return [...taskResults, ...projectResults].slice(0, 8)
  }, [query, tasks, projects])

  useEffect(() => setActiveIndex(0), [query])

  function openResult(result) {
    if (!result) return
    closeSearch()
    navigate(result.href, { state: result.type === 'project' ? { searchQuery: result.title } : null })
  }

  function handleInputKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((current) => results.length ? (current + 1) % results.length : 0)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((current) => results.length ? (current - 1 + results.length) % results.length : 0)
    } else if (event.key === 'Enter' && results.length) {
      event.preventDefault()
      openResult(results[activeIndex])
    }
  }

  return <div ref={rootRef} className={`global-search-wrap ${open ? 'is-open' : ''}`}>
    <div className="global-search-trigger">
      <Search size={17} className="shrink-0" />
      <input
        ref={inputRef}
        type="search"
        value={query}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(event) => { setQuery(event.target.value); setOpen(true) }}
        onKeyDown={handleInputKeyDown}
        placeholder="Search tasks, projects…"
        aria-label="Search workspace"
        aria-expanded={open}
        aria-controls="global-search-results"
        aria-activedescendant={results[activeIndex] ? `global-search-${results[activeIndex].id}` : undefined}
        autoComplete="off"
      />
      <kbd className="global-search-shortcut"><Command size={10} /> K</kbd>
      {query && <button type="button" className="global-search-clear" aria-label="Clear search" onClick={() => { setQuery(''); inputRef.current?.focus() }}><X size={14} /></button>}
      <button type="button" className="global-search-mobile-trigger" aria-label={open ? 'Close search suggestions' : 'Open search'} onClick={() => { if (open) closeSearch(); else setOpen(true) }}>{open ? <X size={17} /> : <Search size={17} />}</button>
    </div>

    {open && <section className="global-search-dropdown" role="dialog" aria-label="Workspace search">
      <div className="global-search-dropdown-heading"><span>{query.trim() ? 'Search results' : 'Quick search'}</span><span>{query.trim() ? `${results.length} found` : 'Tasks & projects'}</span></div>
      <div id="global-search-results" role="listbox" aria-label="Search results" className="global-search-results">
        {!query.trim() && <div className="global-search-empty"><span className="global-search-empty-icon"><Clock3 size={18} /></span><div><p>Find your next thing</p><span>Start typing a task, project, label, or status.</span></div></div>}
        {query.trim() && results.length === 0 && <div className="global-search-empty"><span className="global-search-empty-icon"><Search size={18} /></span><div><p>No matches yet</p><span>Try a different keyword or project name.</span></div></div>}
        {results.map((result, index) => {
          const Icon = result.type === 'task' ? CheckSquare : FolderKanban
          return <button key={result.id} id={`global-search-${result.id}`} type="button" role="option" aria-selected={index === activeIndex} onMouseEnter={() => setActiveIndex(index)} onClick={() => openResult(result)} className={`global-search-result ${index === activeIndex ? 'is-active' : ''}`}>
            <span className={`global-search-result-icon ${result.type}`}><Icon size={17} /></span>
            <span className="global-search-result-copy"><strong>{result.title}</strong><small>{result.type === 'task' ? 'Task' : 'Project'} <span>·</span> {result.subtitle}</small></span>
            <ArrowUpRight size={15} className="global-search-result-arrow" />
          </button>
        })}
      </div>
      <footer className="global-search-footer"><span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span><span><kbd>↵</kbd> Open</span><span><kbd>Esc</kbd> Close</span></footer>
    </section>}
  </div>
}
