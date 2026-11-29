import { useEffect, useRef, useState } from 'react'
import './comments.css'

async function api(path, method, body, signal) {
  const response = await fetch(path, {
    method, signal, headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  if (!response.ok) throw Object.assign(new Error('Request failed'), { status: response.status })
  return response.json()
}

function Composer({ label, submitLabel, initial = '', busy, save, cancel }) {
  const [draft, setDraft] = useState(initial)
  return <form onSubmit={async event => {
    event.preventDefault()
    if (draft.trim() && await save(draft.trim())) setDraft('')
  }}>
    <label>{label}<textarea className="textarea" value={draft} disabled={busy}
      onChange={event => setDraft(event.target.value)} /></label>
    <button className="btn btn--primary btn--sm" disabled={busy || !draft.trim()}>{submitLabel}</button>
    {cancel && <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={cancel}>Cancel</button>}
  </form>
}

function Branch({ node, depth, context }) {
  const [mode, setMode] = useState('')
  const { viewerId, canModerate, mutate, busy } = context
  const path = '/api/comments/' + encodeURIComponent(node._id)
  const hidden = ['deleted', 'removed'].includes(node.status)
  const owns = viewerId && viewerId === node.authorId && !hidden
  function action(label, run) {
    return <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={run}>{label}</button>
  }
  return <li className={depth > 0 && depth <= 3 ? 'comment-indent' : undefined}>
    <article>
      <small className="text-secondary">{context.getAuthorName?.(node.authorId) || node.authorId}</small>
      <p>{hidden ? '[' + node.status + ']' : node.content}</p>
      {viewerId && action('Reply', () => setMode('reply'))}
      {owns && action('Edit', () => setMode('edit'))}
      {owns && action('Delete', () => mutate(path, 'DELETE'))}
      {viewerId && canModerate && !hidden && action('Remove', () => mutate(path + '/moderation', 'PATCH', { removed: true }))}
      {(mode === 'reply' || (mode === 'edit' && owns)) && <Composer key={mode}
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
      <Branch key={child._id} node={child} depth={depth + 1} context={context} />)}</ul>}
  </li>
}

function Thread({ postId, viewerId, getAuthorName, canModerate, request = api, onSignIn }) {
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
        const result = await request(path, 'GET', undefined, controller.signal)
        if (!controller.signal.aborted) setRows(result)
      } catch {
        if (!controller.signal.aborted) setLoadError(true)
      }
    }
    void load()
    return () => controller.abort()
  }, [path, revision, request])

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
      await request(url, method, body)
      refresh()
      return true
    } catch (cause) {
      if (cause?.status === 409) {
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
      : <ul>{rows.map(node => <Branch key={node._id} node={node} depth={0}
        context={{ getAuthorName, viewerId, canModerate, mutate, busy }} />)}</ul>}
  </section>
}

export default function CommentsSection(props) {
  return <Thread key={JSON.stringify([props.postId, props.viewerId])} {...props} />
}
