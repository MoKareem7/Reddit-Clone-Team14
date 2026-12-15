import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import '../../styles/variables.css'
import '../../styles/global.css'
import '../../styles/layout.css'
import VoteButtons from './VoteButtons'

export default function Preview() {
  const [post, setPost] = useState({ postId: 'preview', score: 12, viewerVote: 0 })
  const [signedIn, setSignedIn] = useState(true)
  return <section className="card">
    {['Feed', 'Post detail'].map(title => <section key={title}><h2>{title}</h2>
      <VoteButtons {...post} signedIn={signedIn} onVoteChange={setPost} />
    </section>)}
    <label><input type="checkbox" checked={signedIn} onChange={e => setSignedIn(e.target.checked)} /> Signed in</label>
    <button className="btn btn--secondary" onClick={() => {
      const root = document.documentElement
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
    }}>Switch theme</button>
  </section>
}
createRoot(document.getElementById('root')).render(<Preview />)

