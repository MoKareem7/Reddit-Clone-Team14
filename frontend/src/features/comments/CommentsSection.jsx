import { useEffect, useRef, useState } from 'react'
import './comments.css'

async function api(path, method, body, signal, token) {
  const response = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + path.slice(4), {
    credentials: 'include',
    method, signal, headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: 'Bearer ' + token }),
    },
    body: body && JSON.stringify(body),
  })
  if (!response.ok) throw Object.assign(new Error('Request failed'), { status: response.status })
  return response.json()
}

function buildThread(comments) {
  const nodes = new Map(comments.map(row => [row.id, { ...row, replies: [] }]))
  const roots = []
  for (const node of nodes.values()) {
    const parent = nodes.get(node.parentCommentId)
    if (parent) parent.replies.push(node)
    else roots.push(node)
  }
  return roots
}

function Composer({ label, submitLabel, initial = '', busy, save, cancel }) {
  const [draft, setDraft] = useState(initial)
  return <form onSubmit={async event => {
    event.preventDefault()
    if (draft.trim() && await save(draft.trim())) setDraft('')
  }}>
    <label>{label}<textarea maxLength={10000} className="textarea" value={draft} disabled={busy}
      onChange={event => setDraft(event.target.value)} /></label>
    <button className="btn btn--primary btn--sm" disabled={busy || !draft.trim()}>{submitLabel}</button>
    {cancel && <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={cancel}>Cancel</button>}
  </form>
}

function Branch({ node, depth, context }) {
  const [mode, setMode] = useState('')
  const { viewerId, mutate, busy } = context
  const path = '/api/comments/' + encodeURIComponent(node.id)
  const hidden = ['deleted', 'removed'].includes(node.status)
  const owns = viewerId && node.canEdit && !hidden
  function action(label, run) {
    return <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={run}>{label}</button>
  }
  return <li className={depth > 0 && depth <= 3 ? 'comment-indent' : undefined}>
    <article>
      <small className="text-secondary">{node.author?.displayName || node.author?.username}</small>
      <p>{hidden ? '[' + node.status + ']' : node.content}</p>
      {viewerId && !hidden && action('Reply', () => setMode('reply'))}
      {owns && action('Edit', () => setMode('edit'))}
      {node.canDelete && action('Delete', () => mutate(path, 'DELETE'))}
      {node.canModerate && !node.canDelete && action('Remove', () => mutate(path, 'DELETE'))}
      {!hidden && (mode === 'reply' || (mode === 'edit' && owns)) && <Composer key={mode}
        label={mode === 'reply' ? 'Your reply' : 'Edit comment'} initial={mode === 'edit' ? node.content : ''}
        submitLabel={mode === 'reply' ? 'Post reply' : 'Save changes'} busy={busy} cancel={() => setMode('')}
        save={async content => {
          const ok = mode === 'reply' ? await mutate(path + '/replies', 'POST', { content })
            : await mutate(path, 'PATCH', { content })
          if (ok) setMode('')
          return ok
        }} />}
    </article>
    {node.replies.length > 0 && <ul>{node.replies.map(child =>
      <Branch key={child.id} node={child} depth={depth + 1} context={context} />)}</ul>}
  </li>
}

function Thread({ postId, viewerId, token, onCommentCountChange, request = api, onSignIn }) {
  const [rows, setRows] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const path = '/api/posts/' + encodeURIComponent(postId) + '/comments'
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const result = await request(path, 'GET', undefined, controller.signal, token)
        if (!controller.signal.aborted) setRows(buildThread(result.comments))
      } catch {
        if (!controller.signal.aborted) setLoadError(true)
      }
    }
    void load()
    return () => controller.abort()
  }, [path, revision, request, token])

  function refresh() {
    setLoadError(false)
    setRevision(n => n + 1)
  }
  async function mutate(url, method, body) {
    if (lock.current) return false
    lock.current = true
    setBusy(true)
    setError('')
    try {
      const result = await request(url, method, body, undefined, token)
      if (Number.isInteger(result.commentCount)) onCommentCountChange?.(result.commentCount)
      refresh()
      return true
    } catch (cause) {
      if (cause?.status === 404 || cause?.status === 409) {
        setError('This comment has changed. Refreshing the thread.')
        refresh()
      } else if (cause?.status === 401) {
        setError('Sign in to continue.')
        onSignIn?.()
      } else setError('Could not save your change. Try again.')
      return false
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return <section className="comments-section" aria-label="Comments">
    <h2>Comments</h2>
    {viewerId ? <Composer label="Your comment" submitLabel="Post comment" busy={busy}
      save={content => mutate(path, 'POST', { content })} />
      : onSignIn ? <button className="btn btn--secondary" onClick={onSignIn}>Sign in to comment</button> : <p>Sign in to comment.</p>}
    {error && <p role="alert" className="form-error">{error}</p>}
    {loadError ? <div role="alert">Could not load comments. <button className="btn btn--secondary btn--sm" onClick={refresh}>Retry</button></div>
      : !rows ? <p role="status">Loading comments…</p>
      : rows.length === 0 ? <p>No comments yet.</p>
      : <ul>{rows.map(node => <Branch key={node.id} node={node} depth={0}
        context={{ viewerId, mutate, busy }} />)}</ul>}
  </section>
}

export default function CommentsSection(props) {
  return <Thread key={JSON.stringify([props.postId, props.viewerId])} {...props} />
}
