import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import '../../styles/variables.css'
import '../../styles/global.css'
import '../../styles/layout.css'
import CommentsSection from './CommentsSection'

export default function Preview() {
  const [post, setPost] = useState('a')
  const [signed, setSigned] = useState(true)
  return <main className="card">
    <button onClick={() => setPost(post === 'a' ? 'b' : 'a')}>Switch post</button>
    <button onClick={() => setSigned(!signed)}>Switch viewer</button>
    <button onClick={() => { document.documentElement.dataset.theme = 'dark' }}>Dark theme</button>
    <CommentsSection postId={post} viewerId={signed ? 'user' : null} canModerate={signed}
      onSignIn={() => setSigned(true)} />
  </main>
}
createRoot(document.getElementById('root')).render(<Preview />)
