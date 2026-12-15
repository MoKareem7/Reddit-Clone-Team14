import { useState, useSyncExternalStore } from 'react'
import './VoteButtons.css'

const pendingPosts = new Set()
const listeners = new Set()
function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
function notify() {
  for (const listener of listeners) listener()
}

async function putVote(postId, value, token) {
  const response = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '/posts/' + encodeURIComponent(postId) + '/vote', {
    method: 'PUT', credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: 'Bearer ' + token }),
    },
    body: JSON.stringify({ value }),
  })
  if (!response.ok) throw Object.assign(new Error('Vote failed'), { status: response.status })
  return response.json()
}

export default function VoteButtons({ postId, score, userVote, token, signedIn, onVoteChange, onSignIn, requestVote = putVote }) {
  const pending = useSyncExternalStore(subscribe, () => pendingPosts.has(postId))
  const [error, setError] = useState('')
  function signIn() {
    setError('Sign in to vote.')
    onSignIn?.()
  }
  async function vote(direction) {
    if (pendingPosts.has(postId)) return
    if (!signedIn) return signIn()
    pendingPosts.add(postId)
    notify()
    setError('')
    try {
      const result = await requestVote(postId, userVote === direction ? 0 : direction, token)
      if (result.postId !== postId || !Number.isSafeInteger(result.score) || ![-1, 0, 1].includes(result.userVote)) {
        throw new Error('Invalid vote response')
      }
      onVoteChange(result)
    } catch (cause) {
      if (cause?.status === 401) signIn()
      else setError('Could not save your vote. Try again.')
    } finally {
      pendingPosts.delete(postId)
      notify()
    }
  }
  function arrow(value, label) {
    return <button type="button" className="icon-btn" aria-label={label} aria-pressed={userVote === value}
      aria-disabled={pending} onClick={event => { event.stopPropagation(); void vote(value) }}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill={userVote === value ? 'currentColor' : 'none'}
        stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path transform={value === -1 ? 'rotate(180 12 12)' : undefined} d="M12 3l9 10h-6v8H9v-8H3z" />
      </svg>
    </button>
  }
  return <span className="vote-control">
    <span className="vote-buttons" role="group" aria-label="Post vote" aria-busy={pending}>
      {arrow(1, 'Upvote')}
      <span aria-live="polite"><span className="visually-hidden">Score </span>{score}</span>
      {arrow(-1, 'Downvote')}
    </span>
    {error && <span className="form-error" role="alert">{error}</span>}
  </span>
}
