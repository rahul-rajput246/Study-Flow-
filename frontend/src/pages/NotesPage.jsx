import { useCallback, useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import api, { extractErrorMessage } from '../api/client'
import { ConfirmModal, EmptyState, LoadingSpinner } from '../components/UI'
import { useToast } from '../context/ToastContext'

const EMPTY_NOTE = { title: '', content: '', subject_id: '', topic_id: '', is_pinned: false, tag_ids: [] }

export default function NotesPage() {
  const toast = useToast()
  const [notes, setNotes] = useState([])
  const [subjects, setSubjects] = useState([])
  const [topics, setTopics] = useState([])
  const [tags, setTags] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterSubject, setFilterSubject] = useState('')
  const [filterTag, setFilterTag] = useState('')
  const [pinnedOnly, setPinnedOnly] = useState(false)

  const [selected, setSelected] = useState(null)
  const [form, setForm] = useState(EMPTY_NOTE)
  const [previewMode, setPreviewMode] = useState(false)
  const [newTag, setNewTag] = useState('')
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams()
      if (search.trim()) qs.set('search', search.trim())
      if (filterSubject) qs.set('subject_id', filterSubject)
      if (filterTag) qs.set('tag_id', filterTag)
      if (pinnedOnly) qs.set('pinned_only', '1')
      const [nRes, sRes, tRes, tgRes] = await Promise.all([
        api.get(`/notes?${qs.toString()}`),
        api.get('/subjects'),
        api.get('/topics'),
        api.get('/tags'),
      ])
      setNotes(nRes.data.data || [])
      setSubjects(sRes.data.data || [])
      setTopics(tRes.data.data || [])
      setTags(tgRes.data.data || [])
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load notes.'))
    } finally {
      setLoading(false)
    }
  }, [search, filterSubject, filterTag, pinnedOnly, toast])

  useEffect(() => {
    load()
  }, [load])

  const startNew = () => {
    setSelected('new')
    setForm(EMPTY_NOTE)
    setPreviewMode(false)
  }

  const pickNote = (n) => {
    setSelected(n)
    setForm({
      title: n.title,
      content: n.content,
      subject_id: n.subject_id || '',
      topic_id: n.topic_id || '',
      is_pinned: Boolean(n.is_pinned),
      tag_ids: (n.tags || []).map((tg) => tg.id),
    })
    setPreviewMode(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setBusy(true)
    const payload = {
      ...form,
      subject_id: form.subject_id ? Number(form.subject_id) : null,
      topic_id: form.topic_id ? Number(form.topic_id) : null,
    }
    try {
      if (selected && selected !== 'new') {
        const { data } = await api.put(`/notes/${selected.id}`, payload)
        setSelected(data.data)
        toast.success('Note updated.')
      } else {
        const { data } = await api.post('/notes', payload)
        setSelected(data.data)
        toast.success('Note created.')
      }
      setPreviewMode(true)
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const handleTogglePin = async (note) => {
    try {
      await api.post(`/notes/${note.id}/pin`)
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    }
  }

  const handleCreateTag = async (e) => {
    e.preventDefault()
    if (!newTag.trim()) return
    try {
      await api.post('/tags', { name: newTag.trim() })
      setNewTag('')
      toast.success('Tag created.')
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try {
      await api.delete(`/notes/${deleteTarget.id}`)
      toast.info('Note deleted.')
      if (selected?.id === deleteTarget.id) setSelected(null)
      setDeleteTarget(null)
      load()
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const toggleTagId = (id) => {
    setForm((prev) => ({
      ...prev,
      tag_ids: prev.tag_ids.includes(id)
        ? prev.tag_ids.filter((x) => x !== id)
        : [...prev.tag_ids, id],
    }))
  }

  const filteredTopics = form.subject_id
    ? topics.filter((t) => String(t.subject_id) === String(form.subject_id))
    : topics

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div>
          <h3 className="fw-bold mb-0">Notes &amp; Learning Journal</h3>
          <p className="small sf-muted mb-0">Markdown notes safely rendered with subjects, topics, tags, and pins.</p>
        </div>
        <button type="button" className="btn btn-sf-primary" onClick={startNew}>
          <i className="bi bi-plus-lg me-1" /> New Note
        </button>
      </div>

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="sf-card p-3 mb-3">
            <input type="text" className="form-control form-control-sm mb-2" placeholder="Search notes..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <div className="row g-2 mb-2">
              <div className="col-6">
                <select className="form-select form-select-sm" value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}>
                  <option value="">All subjects</option>
                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="col-6">
                <select className="form-select form-select-sm" value={filterTag} onChange={(e) => setFilterTag(e.target.value)}>
                  <option value="">All tags</option>
                  {tags.map((tg) => <option key={tg.id} value={tg.id}>#{tg.name}</option>)}
                </select>
              </div>
            </div>
            <div className="d-flex justify-content-between align-items-center">
              <div className="form-check form-switch mb-0">
                <input id="pinOnly" type="checkbox" className="form-check-input" checked={pinnedOnly} onChange={(e) => setPinnedOnly(e.target.checked)} />
                <label htmlFor="pinOnly" className="form-check-label small sf-muted">Pinned only</label>
              </div>
              <form className="d-flex gap-1" onSubmit={handleCreateTag}>
                <input type="text" className="form-control form-control-sm" style={{ width: 110 }} placeholder="New tag..." value={newTag} onChange={(e) => setNewTag(e.target.value)} />
                <button type="submit" className="btn btn-sm btn-sf-subtle">+</button>
              </form>
            </div>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : notes.length === 0 ? (
            <div className="sf-card"><EmptyState icon="bi-journal" title="No notes yet" description="Capture summaries, formulas, and session reflections." /></div>
          ) : (
            <div className="d-flex flex-column gap-2">
              {notes.map((n) => (
                <div
                  key={n.id}
                  onClick={() => pickNote(n)}
                  className="sf-card p-3 sf-cursor-pointer"
                  style={{ borderColor: selected?.id === n.id ? 'var(--sf-primary)' : 'var(--sf-border)' }}
                >
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                    <strong className="text-truncate">{n.is_pinned && <i className="bi bi-pin-angle-fill text-warning me-1" />}{n.title}</strong>
                    <button
                      type="button"
                      className="btn btn-sm btn-link p-0 sf-muted"
                      onClick={(e) => { e.stopPropagation(); handleTogglePin(n) }}
                      title={n.is_pinned ? 'Unpin' : 'Pin'}
                    >
                      <i className={`bi ${n.is_pinned ? 'bi-pin-fill text-warning' : 'bi-pin'}`} />
                    </button>
                  </div>
                  <div className="small sf-muted text-truncate mb-2">{n.content}</div>
                  <div className="d-flex flex-wrap gap-1">
                    {n.subject && <span className="badge text-bg-light text-dark">{n.subject.name}</span>}
                    {(n.tags || []).map((tg) => (
                      <span key={tg.id} className="badge text-bg-secondary bg-opacity-75">#{tg.name}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="col-lg-7">
          <div className="sf-card p-4 h-100 d-flex flex-column">
            {!selected ? (
              <div className="my-auto">
                <EmptyState
                  icon="bi-journal-richtext"
                  title="Select or create a note"
                  description="Write structured Markdown notes with headings, code blocks, tags, and safe live preview."
                  action={
                    <button type="button" className="btn btn-sf-primary btn-sm px-3" onClick={startNew}>
                      <i className="bi bi-plus-lg me-1" /> Create New Note
                    </button>
                  }
                />
              </div>
            ) : (
              <form onSubmit={handleSave}>
                <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                  <div className="btn-group btn-group-sm">
                    <button type="button" className={`btn ${!previewMode ? 'btn-sf-primary' : 'btn-sf-subtle'}`} onClick={() => setPreviewMode(false)}>Edit</button>
                    <button type="button" className={`btn ${previewMode ? 'btn-sf-primary' : 'btn-sf-subtle'}`} onClick={() => setPreviewMode(true)}>Preview</button>
                  </div>
                  <div className="d-flex gap-2">
                    {selected !== 'new' && (
                      <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setDeleteTarget(selected)}>
                        <i className="bi bi-trash" />
                      </button>
                    )}
                    <button type="submit" className="btn btn-sm btn-sf-primary" disabled={busy}>
                      {busy ? 'Saving...' : 'Save Note'}
                    </button>
                  </div>
                </div>

                {previewMode ? (
                  <div>
                    <h4 className="fw-bold mb-2">{form.title || 'Untitled Note'}</h4>
                    <div className="sf-markdown pt-2 border-top" style={{ borderColor: 'var(--sf-border)' }}>
                      <ReactMarkdown>{form.content || '_Nothing written yet._'}</ReactMarkdown>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="mb-3">
                      <input type="text" className="form-control fw-semibold" required placeholder="Note title..." value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                    </div>
                    <div className="row g-2 mb-3">
                      <div className="col-sm-6">
                        <select className="form-select form-select-sm" value={form.subject_id} onChange={(e) => setForm({ ...form, subject_id: e.target.value, topic_id: '' })}>
                          <option value="">No subject</option>
                          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                      </div>
                      <div className="col-sm-6">
                        <select className="form-select form-select-sm" value={form.topic_id} onChange={(e) => setForm({ ...form, topic_id: e.target.value })}>
                          <option value="">No topic</option>
                          {filteredTopics.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="mb-3">
                      <textarea rows={12} className="form-control font-monospace small" required placeholder="Write Markdown notes here (# Heading, **bold**, `code`, lists)..." value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
                    </div>
                    {tags.length > 0 && (
                      <div className="d-flex flex-wrap gap-1 align-items-center">
                        <span className="small sf-muted me-1">Tags:</span>
                        {tags.map((tg) => (
                          <button
                            key={tg.id}
                            type="button"
                            className={`btn btn-sm ${form.tag_ids.includes(tg.id) ? 'btn-sf-primary' : 'btn-sf-subtle'}`}
                            onClick={() => toggleTagId(tg.id)}
                          >
                            #{tg.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </form>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Note?"
        message={`Delete "${deleteTarget?.title}"?`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
