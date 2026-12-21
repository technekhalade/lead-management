'use client'

import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { sexOptions, type LeadRecord, type Project, type Workspace } from '@/lib/leadbook-model'
import { deleteRecord, saveRecord } from './workspace-actions'

const paths = {
  logo: 'M3.5 5.5h6l2 2-2 2h-6v-4Zm11 0h6v4h-6l-2-2 2-2ZM3.5 14.5h6l2 2-2 2h-6v-4Zm11 0h6v4h-6l-2-2 2-2Z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm4-4a4 4 0 0 1 0 8',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z',
  link: 'M10 13.5a4 4 0 0 0 5.7 0l3.5-3.5a4 4 0 0 0-5.7-5.7l-2 2m2.5 4.2a4 4 0 0 0-5.7 0l-3.5 3.5a4 4 0 0 0 5.7 5.7l2-2',
  chevron: 'm9 6 6 6-6 6',
  down: 'm6 9 6 6 6-6',
  previous: 'm15 6-6 6 6 6',
  plus: 'M12 5v14M5 12h14',
  search: 'm21 21-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  filter: 'M4 7h16M7 12h10m-7 5h4',
  edit: 'm14 6 4 4M4 20l4-.8L20 7l-4-4L4 15l-.8 5Z',
  trash: 'M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5',
  close: 'm6 6 12 12M18 6 6 18',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3m-11 0h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm6 5v2',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  external: 'M13 5h6v6m0-6-9 9m7-1v6H5V7h6',
  grid: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z',
  check: 'm5 12 4 4L19 6',
} as const
type IconName = keyof typeof paths
function Icon({ name, className = 'size-5' }: { name: IconName; className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}><path d={paths[name]} /></svg>
}

const primary = 'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-brand/70'
const secondary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-canvas disabled:cursor-not-allowed disabled:text-muted'
const iconButton = 'inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-brand-soft hover:text-brand-dark disabled:cursor-not-allowed disabled:text-muted'
const field = 'min-h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-muted'
const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const metrics: { key: 'leads' | 'assigned' | 'projects'; label: string; note: string; icon: IconName; color: string }[] = [
  { key: 'leads', label: 'Total leads', note: 'Contacts in your directory', icon: 'users', color: 'bg-[#efebff] text-[#5945cf]' },
  { key: 'assigned', label: 'Assigned leads', note: 'Linked to at least one project', icon: 'link', color: 'bg-[#e3f5ee] text-[#176b50]' },
  { key: 'projects', label: 'Total projects', note: 'Projects in this workspace', icon: 'folder', color: 'bg-[#e6efff] text-[#2658a9]' },
]
const navigation = [
  { key: 'leads', label: 'Leads', icon: 'users' },
  { key: 'projects', label: 'Projects', icon: 'folder' },
] as const
type View = (typeof navigation)[number]['key']
type Editor =
  | { mode: 'edit'; kind: 'lead'; item?: LeadRecord }
  | { mode: 'edit'; kind: 'project'; item?: Project }
  | { mode: 'delete'; kind: 'lead' | 'project'; item: LeadRecord | Project }

const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join('').toLocaleUpperCase()
const tones = ['bg-[#efebff] text-[#513aba]', 'bg-[#e5efff] text-[#28569e]', 'bg-[#e4f5ee] text-[#1b654d]', 'bg-[#ffece6] text-[#93492f]']
const toneFor = (key: string) => tones[Array.from(key).reduce((sum, char) => sum + (char.codePointAt(0) ?? 0), 0) % tones.length]

function EmptyArt({ locked, project }: { locked: boolean; project: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 130" className="h-[113px] w-[174px]" fill="none">
      <ellipse cx="100" cy="113" rx="61" ry="8" fill="#f0edfc" />
      <circle cx="100" cy="63" r="56" fill="#f6f3ff" />
      <circle cx="100" cy="63" r="44" stroke="#e7dfff" strokeDasharray="3 5" />
      <path d="M40 52h10m-5-5v10m110 18h12m-6-6v12M151 28h8m-4-4v8M47 92h6m-3-3v6" stroke="#ad9af7" strokeWidth="1.5" strokeLinecap="round"/>
      <g transform="rotate(-10 95 67)">
        <rect x="63" y="43" width="73" height="49" rx="9" fill="#e5dcff" stroke="#a38af5" strokeWidth="1.5"/>
      </g>
      <rect x="64" y="48" width="76" height="53" rx="10" fill="white" stroke="#967cf2" strokeWidth="1.5"/>
      {project ? <path d="M73 70v12h23V68H85l-3-3h-9v5Z" fill="#e9e2ff" stroke="#775ce6" strokeWidth="1.4" strokeLinejoin="round"/> : <><circle cx="83" cy="68" r="4.5" fill="#e8dfff" stroke="#775ce6" strokeWidth="1.4"/><path d="M74 83c0-8 18-8 18 0" stroke="#775ce6" strokeWidth="1.4" strokeLinecap="round"/></>}
      <path d="M101 68h23m-23 7h17m-17 7h10" stroke="#b5a4ef" strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx="132" cy="97" r="15" fill="#5945cf" stroke="#f8f5ff" strokeWidth="3"/>
      {locked ? <path d="M128 96h8v6h-8zm2 0v-2a2 2 0 0 1 4 0v2" stroke="white" strokeWidth="1.3" strokeLinejoin="round"/> : <path d="M128 97h8m-4-4v8" stroke="white" strokeWidth="1.6" strokeLinecap="round"/>}
    </svg>
  )
}

function Dialog({ editor, projects, onClose, onDone }: { editor: Editor; projects: Project[]; onClose: () => void; onDone: (message: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const deleting = editor.mode === 'delete'
  const lead = editor.mode === 'edit' && editor.kind === 'lead' ? editor.item : undefined
  const verb = deleting ? 'Delete' : editor.item ? 'Edit' : 'Add'
  const title = `${verb} ${editor.kind}`

  useEffect(() => {
    const dialog = ref.current
    const trigger = document.activeElement
    dialog?.showModal()
    dialog?.querySelector<HTMLElement>('[data-initial-focus]')?.focus()
    return () => {
      dialog?.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const data = new FormData(event.currentTarget)
    setError('')
    startTransition(async () => {
      try {
        const result = editor.mode === 'delete'
          ? await deleteRecord(editor.kind, editor.item.id)
          : await saveRecord(editor.kind, editor.item?.id ?? null, data)
        if (!result.ok) setError(result.message)
        else onDone(`${editor.kind === 'lead' ? 'Lead' : 'Project'} ${deleting ? 'deleted' : editor.item ? 'updated' : 'added'}.`)
      } catch {
        setError('Could not reach the workspace. Please try again.')
      }
    })
  }

  return (
    <dialog ref={ref} aria-labelledby="editor-title" onCancel={(event) => { event.preventDefault(); if (!pending) onClose() }} className="m-auto max-h-[90dvh] w-[min(32rem,calc(100%-2rem))] overflow-auto rounded-2xl border border-line bg-white p-0 text-ink shadow-2xl backdrop:bg-[#17132f]/40">
      <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-3">
        <h2 id="editor-title" className="font-display text-xl font-extrabold">{title}</h2>
        <button type="button" aria-label="Close dialog" onClick={onClose} disabled={pending} className={iconButton}><Icon name="close" /></button>
      </div>
      <form onSubmit={submit}>
        <div className="space-y-4 px-6 py-5">
          {deleting ? (
            <p className="break-words text-sm leading-6 text-muted">Delete <strong className="text-ink">{editor.item.name}</strong>? This cannot be undone. {editor.kind === 'lead' ? 'The lead will also be removed from its linked projects.' : 'A project can only be deleted after it has been unlinked from every lead.'}</p>
          ) : (
            <fieldset disabled={pending} className="space-y-4">
              <label className="grid gap-1.5 text-sm font-semibold">{editor.kind === 'lead' ? 'Customer name' : 'Project name'}
                <input name="name" required maxLength={120} defaultValue={editor.item?.name} placeholder={editor.kind === 'lead' ? 'e.g. Jordan Lee' : 'e.g. Website redesign'} data-initial-focus className={field} />
              </label>
              {editor.kind === 'lead' && <>
                <label className="grid gap-1.5 text-sm font-semibold">Contact
                  <input name="contact" required maxLength={160} defaultValue={lead?.contact} placeholder="Email address or phone number" className={field} />
                </label>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-sm font-semibold">Age <span className="sr-only">(optional)</span>
                    <input name="age" type="number" min="0" max="120" step="1" defaultValue={lead?.age ?? ''} placeholder="Optional" className={field} />
                  </label>
                  <label className="grid gap-1.5 text-sm font-semibold">Sex <span className="sr-only">(optional)</span>
                    <select name="sex" defaultValue={lead?.sex ?? ''} className={field}><option value="">Not specified</option>{sexOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select>
                  </label>
                </div>
                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold">Linked projects</legend>
                  {projects.length ? <div className="max-h-44 overflow-y-auto rounded-lg border border-line px-3">
                    {projects.map((project) => <label key={project.id} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm wrap-anywhere"><input name="projects" type="checkbox" value={project.id} defaultChecked={lead?.projectIds.includes(project.id)} className="size-4 shrink-0 accent-brand" />{project.name}</label>)}
                  </div> : <p className="rounded-lg bg-canvas p-3 text-sm text-muted">Create a project first to link it to this lead.</p>}
                </fieldset>
              </>}
            </fieldset>
          )}
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-line bg-canvas px-6 py-4">
          <button type="button" onClick={onClose} disabled={pending} className={secondary} data-initial-focus={deleting ? '' : undefined}>Cancel</button>
          <button type="submit" disabled={pending} className={deleting ? 'min-h-11 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed' : primary}>{pending ? (deleting ? 'Deleting…' : 'Saving…') : deleting ? title : 'Save changes'}</button>
        </div>
      </form>
    </dialog>
  )
}

const pageSize = 8
const leadHeadings = [
  ['Customer name', 'w-[25%]'], ['Contact', 'w-[23%]'], ['Age', 'w-[7%]'],
  ['Sex', 'w-[13%]'], ['Linked projects', 'w-[23%]'], ['Actions', 'w-[9%]'],
]
const projectHeadings = [['Project name', 'w-[44%]'], ['Linked leads', 'w-[21%]'], ['Date added', 'w-[21%]'], ['Actions', 'w-[14%]']]
const cell = 'flex min-w-0 items-center justify-between gap-3 px-4 py-2 text-sm wrap-anywhere md:table-cell md:px-4 md:py-3 md:align-middle'

function Cell({ label, children }: { label: string; children: ReactNode }) {
  return <td className={cell}><span aria-hidden="true" className="shrink-0 font-medium text-muted md:hidden">{label}</span><div className="min-w-0 text-right md:text-left">{children}</div></td>
}

function RowActions({ item, onEdit, onDelete }: { item: LeadRecord | Project; onEdit: () => void; onDelete: () => void }) {
  return <div className="flex justify-end md:justify-start">
    <button type="button" aria-label={`Edit ${item.name}`} title="Edit" onClick={onEdit} className={iconButton}><Icon name="edit" className="size-4" /></button>
    <button type="button" aria-label={`Delete ${item.name}`} title="Delete" onClick={onDelete} className={`${iconButton} hover:bg-red-50 hover:text-red-800`}><Icon name="trash" className="size-4" /></button>
  </div>
}

export function WorkspaceView({ workspace }: { workspace: Workspace }) {
  const router = useRouter()
  const [view, setView] = useState<View>('leads')
  const [query, setQuery] = useState('')
  const [projectFilter, setProjectFilter] = useState('')
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [notice, setNotice] = useState('')
  const { status, leads, projects } = workspace
  const ready = status === 'ready'
  const locked = status === 'locked'
  const isLeads = view === 'leads'
  const kind = isLeads ? 'lead' : 'project'
  const viewName = isLeads ? 'Leads' : 'Projects'
  const search = query.trim().toLocaleLowerCase()
  const projectById = new Map(projects.map((project) => [project.id, project]))
  const activeFilter = projectFilter === 'unassigned' || projects.some((project) => `id:${project.id}` === projectFilter) ? projectFilter : ''
  const countsByProject = new Map<Project['id'], number>()
  for (const lead of leads) for (const id of lead.projectIds) countsByProject.set(id, (countsByProject.get(id) ?? 0) + 1)
  const assigned = leads.filter((lead) => lead.projectIds.some((id) => projectById.has(id))).length
  const stats = { leads: leads.length, assigned, projects: projects.length }
  const visibleLeads = leads.filter((lead) => {
    const projectIds = lead.projectIds.filter((id) => projectById.has(id))
    const matchesProject = !activeFilter || (activeFilter === 'unassigned' ? !projectIds.length : projectIds.some((id) => `id:${id}` === activeFilter))
    return matchesProject && [lead.name, lead.contact].some((value) => value.toLocaleLowerCase().includes(search))
  })
  const visibleProjects = projects.filter((project) => project.name.toLocaleLowerCase().includes(search))
  const total = isLeads ? visibleLeads.length : visibleProjects.length
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(page, pages)
  const offset = (current - 1) * pageSize
  const filtered = Boolean(search || (isLeads && activeFilter))

  function switchView(next: View) {
    if (next === view) return
    setView(next); setQuery(''); setProjectFilter(''); setPage(1); setNotice('')
  }

  return (
    <div className="min-h-screen bg-canvas font-sans text-ink lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="flex flex-col border-b border-line bg-white lg:sticky lg:top-0 lg:h-screen lg:border-r lg:border-b-0">
        <div className="flex items-center gap-3 px-5 py-5 lg:h-[77px] lg:border-b lg:border-line lg:px-6">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-white"><Icon name="logo" className="size-6" /></div>
          <div className="font-display text-[22px] leading-tight font-extrabold tracking-[-0.06em]">Leadbook<span className="text-brand">.</span></div>
        </div>
        <nav aria-label="Workspace" className="px-4 pb-3 lg:pt-8">
          <p className="mb-3 hidden px-3 text-sm font-semibold text-muted lg:block">Workspace</p>
          <div className="grid grid-cols-2 gap-1 lg:grid-cols-1">
            {navigation.map(({ key, label, icon }) => <button type="button" key={key} onClick={() => switchView(key)} aria-pressed={view === key} className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-left text-sm font-semibold ${view === key ? 'bg-brand-soft text-brand-dark' : 'text-muted hover:bg-canvas hover:text-ink'}`}><Icon name={icon} className="size-[18px]" />{label}{view === key && <span aria-hidden="true" className="ml-auto size-1.5 rounded-full bg-brand" />}</button>)}
          </div>
        </nav>
        <div className="mt-auto hidden border-t border-line p-4 lg:block">
          <a href="/admin" className="flex min-h-12 items-center gap-3 rounded-lg px-2 text-sm font-semibold hover:bg-canvas">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-canvas text-muted"><Icon name="grid" className="size-4" /></span>
            <span>Admin panel</span><Icon name="external" className="ml-auto size-4 text-muted" />
          </a>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="flex min-h-[77px] items-center justify-between gap-3 border-b border-line bg-white px-5 sm:px-8 xl:px-10">
          <div aria-label={`Workspace / ${viewName}`} className="flex min-w-0 items-center gap-2 text-sm"><span className="hidden text-muted sm:inline">Workspace</span><Icon name="chevron" className="hidden size-4 text-muted sm:block" /><span className="font-semibold">{viewName}</span></div>
          <div className="flex min-h-9 items-center gap-2 rounded-full border border-line bg-white px-3 text-sm font-medium text-muted"><span className={`size-2 rounded-full ${ready ? 'bg-[#268661]' : 'bg-brand'}`} />{ready ? 'Connected workspace' : 'Private workspace'}</div>
        </header>
        <main className="mx-auto max-w-[1500px] px-5 pt-7 pb-10 sm:px-8 sm:pt-8 xl:px-10">
          <section className="relative isolate flex flex-wrap items-end justify-between gap-5 overflow-hidden rounded-2xl border border-[#e6dfff] bg-[#f0ecff] px-5 py-6 sm:px-7 sm:py-7">
            <svg aria-hidden="true" viewBox="0 0 420 170" className="pointer-events-none absolute -right-7 -bottom-5 -z-10 hidden h-[190px] w-[470px] text-[#dcd1fa] sm:block" fill="none">
              <path d="M0 164C96 164 139 4 278 4h142M34 171C128 171 155 24 293 24h127M67 177C167 177 181 45 309 45h111M104 183C201 183 209 68 320 68h100M142 186C239 186 235 92 341 92h79M184 187C275 187 262 114 362 114h58M229 187C299 187 300 138 377 138h43" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="262" cy="53" r="4" fill="#c4b1f7" /><circle cx="157" cy="97" r="3" fill="#bdabf0" />
            </svg>
            <div>
              <p className="mb-2 flex items-center gap-2 text-sm font-bold text-brand-dark"><Icon name={isLeads ? 'users' : 'folder'} className="size-4" /> CONTACT MANAGEMENT</p>
              <h1 className="font-display text-[38px] leading-[1.08] font-extrabold tracking-[-0.055em] sm:text-[46px]">{viewName}</h1>
              <p className="mt-2 max-w-lg text-sm leading-6 text-muted sm:text-base">{isLeads ? 'Manage customer contacts and the projects they’re connected to.' : 'Organize your projects and see which leads are linked to each one.'}</p>
            </div>
            {ready ? <button type="button" onClick={() => setEditor({ mode: 'edit', kind })} className={primary}><Icon name="plus" className="size-[18px]" /> Add {kind}</button> : locked ? <a href="/admin" className={primary}><Icon name="lock" className="size-[17px]" /> Admin sign-in</a> : <button type="button" className={primary} onClick={() => router.refresh()}>Retry connection</button>}
          </section>

          <section aria-label="Workspace overview" className="mt-5 grid gap-3 sm:grid-cols-3 sm:gap-4">
            {metrics.map(({ key, label, note, icon, color }) => <div key={key} className="rounded-xl border border-line bg-white p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${color}`}><Icon name={icon} className="size-[19px]" /></span><h2 className="text-sm font-semibold text-muted">{label}</h2>
              </div>
              <p className="mt-2 font-display text-[30px] leading-tight font-extrabold tracking-tight tabular-nums">{ready ? stats[key] : <span aria-label="Not available">—</span>}</p>
              <p className="mt-1 text-sm leading-5 text-muted">{note}</p>
            </div>)}
          </section>

          <section aria-labelledby="directory-title" className="mt-5 overflow-hidden rounded-xl border border-line bg-white">
            <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 sm:px-6">
              <div><div className="flex flex-wrap items-center gap-2.5"><h2 id="directory-title" className="font-display text-xl font-extrabold tracking-tight">{isLeads ? 'Lead directory' : 'Project directory'}</h2>{ready && <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-dark">{isLeads ? leads.length : projects.length}</span>}</div>
                <p className="mt-1 text-sm leading-5 text-muted">{isLeads ? 'Search your contacts or filter by linked project.' : 'Search your projects and review their linked leads.'}</p></div>
            </div>
            <div className="flex flex-wrap gap-2.5 px-5 py-4 sm:px-6">
              <label className="relative w-full max-w-full sm:w-[300px]">
                <span className="sr-only">Search {view}</span><Icon name="search" className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted" />
                <input type="search" disabled={!ready} placeholder={isLeads ? 'Search by name or contact…' : 'Search by project name…'} value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} className={`${field} pl-9 disabled:cursor-not-allowed disabled:bg-canvas`} />
              </label>
              {isLeads && <label className="relative w-full max-w-full sm:w-[210px]">
                <span className="sr-only">Filter by project</span><Icon name="filter" className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted" /><Icon name="down" className="pointer-events-none absolute top-3.5 right-3 size-4 text-muted" />
                <select disabled={!ready} className={`${field} appearance-none truncate pr-8 pl-9 disabled:cursor-not-allowed disabled:bg-canvas`} value={activeFilter} onChange={(event) => { setProjectFilter(event.target.value); setPage(1) }}>
                  <option value="">All projects</option><option value="unassigned">Unassigned leads</option>{projects.map((project) => <option key={project.id} value={`id:${project.id}`}>{project.name}</option>)}
                </select>
              </label>}
            </div>
            <table className="block w-full border-t border-line md:table md:table-fixed">
              <thead className="hidden bg-[#f8f9fd] text-left md:table-header-group"><tr>{(isLeads ? leadHeadings : projectHeadings).map(([name, width]) => <th key={name} scope="col" className={`${width} px-4 py-3 text-sm leading-5 font-semibold text-muted ${name === 'Actions' ? 'md:w-[105px]' : ''}`}>{name}</th>)}</tr></thead>
              <tbody className="block divide-y divide-line md:table-row-group">
                {isLeads ? visibleLeads.slice(offset, offset + pageSize).map((lead) => (
                  <tr key={lead.id} className="block border-t border-line md:table-row">
                    <Cell label="Customer name"><div className="flex items-center gap-2.5 font-semibold"><span className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold ${toneFor(lead.name)}`}>{initials(lead.name)}</span><span>{lead.name}</span></div></Cell>
                    <Cell label="Contact"><span className="text-muted">{lead.contact}</span></Cell>
                    <Cell label="Age">{lead.age ?? '—'}</Cell>
                    <Cell label="Sex">{sexOptions.find((option) => option.value === lead.sex)?.label ?? '—'}</Cell>
                    <Cell label="Linked projects"><div className="flex flex-wrap justify-end gap-1.5 md:justify-start">{lead.projectIds.some((id) => projectById.has(id)) ? lead.projectIds.map((id) => {
                      const project = projectById.get(id)
                      return project ? <span key={id} className={`max-w-full rounded-md px-2 py-1 text-xs leading-4 font-semibold ${toneFor(project.name)}`}>{project.name}</span> : null
                    }) : <span className="text-muted">Unassigned</span>}</div></Cell>
                    <Cell label="Actions"><RowActions item={lead} onEdit={() => setEditor({ mode: 'edit', kind: 'lead', item: lead })} onDelete={() => setEditor({ mode: 'delete', kind: 'lead', item: lead })} /></Cell>
                  </tr>
                )) : visibleProjects.slice(offset, offset + pageSize).map((project) => (
                  <tr key={project.id} className="block border-t border-line md:table-row">
                    <Cell label="Project name"><div className="flex items-center gap-2.5 font-semibold"><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${toneFor(project.name)}`}><Icon name="folder" className="size-4" /></span>{project.name}</div></Cell>
                    <Cell label="Linked leads">{countsByProject.get(project.id) ?? 0}</Cell>
                    <Cell label="Date added"><span className="text-muted">{dateFormat.format(new Date(project.createdAt))}</span></Cell>
                    <Cell label="Actions"><RowActions item={project} onEdit={() => setEditor({ mode: 'edit', kind: 'project', item: project })} onDelete={() => setEditor({ mode: 'delete', kind: 'project', item: project })} /></Cell>
                  </tr>
                ))}
                {total === 0 && <tr className="block md:table-row"><td colSpan={isLeads ? 6 : 4} className="block border-t border-line md:table-cell"><div className="flex flex-col items-center px-5 pt-5 pb-7 text-center">
                  <EmptyArt locked={locked} project={!isLeads} />
                  <h3 className="mt-1 font-display text-xl font-extrabold tracking-tight">{locked ? 'Sign in to view your workspace' : !ready ? 'Workspace temporarily unavailable' : filtered ? `No matching ${view}` : `No ${view} yet`}</h3>
                  <p className="mt-1 max-w-sm text-sm leading-6 text-muted">{locked ? 'Customer records and project details are only available to authorized workspace admins.' : !ready ? 'Your records couldn’t be loaded. Retry the connection in a moment.' : filtered ? 'Try a different search or clear the current filters.' : isLeads ? 'Add a customer to start building your contact directory.' : 'Add a project to organize and link your leads.'}</p>
                  {locked ? <a href="/admin" className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-brand-dark hover:bg-brand-soft">Continue to admin <Icon name="arrow" className="size-4" /></a> : ready && <button type="button" className={`${secondary} mt-3`} onClick={() => { if (filtered) { setQuery(''); setProjectFilter(''); setPage(1) } else setEditor({ mode: 'edit', kind }) }}>{filtered ? 'Clear filters' : `Add ${kind}`}</button>}
                </div></td></tr>}
              </tbody>
            </table>
            <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-1 text-sm text-muted sm:px-6">
              <p>{ready ? total ? `Showing ${offset + 1}–${Math.min(offset + pageSize, total)} of ${total} ${view}` : `Showing 0 ${view}` : locked ? 'Directory access requires sign-in' : 'Directory unavailable'}</p>
              {ready && pages > 1 && <div className="flex items-center gap-1"><button type="button" className={iconButton} aria-label="Previous page" disabled={current <= 1} onClick={() => setPage(current - 1)}><Icon name="previous" className="size-4" /></button><span>Page {current} of {pages}</span><button type="button" className={iconButton} aria-label="Next page" disabled={current >= pages} onClick={() => setPage(current + 1)}><Icon name="chevron" className="size-4" /></button></div>}
            </div>
          </section>
          <footer className="mt-4 flex flex-wrap justify-between gap-2 text-sm text-muted"><span>Leadbook Workspace</span><span className="inline-flex items-center gap-2"><Icon name="lock" className="size-3.5" /> Staff access only</span></footer>
        </main>
      </div>
      <div role="status" className={notice ? 'fixed right-4 bottom-4 z-10 flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold shadow-lg' : 'sr-only'}>{notice && <><Icon name="check" className="size-4 text-[#176b50]" />{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss notification" className={iconButton}><Icon name="close" className="size-4" /></button></>}</div>
      {editor && <Dialog editor={editor} projects={projects} onClose={() => setEditor(null)} onDone={(message) => { setEditor(null); setNotice(message); router.refresh() }} />}
    </div>
  )
}
