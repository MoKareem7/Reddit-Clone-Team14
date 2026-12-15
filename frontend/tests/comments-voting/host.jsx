import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import VoteButtons from '../../src/features/votes/VoteButtons'
import CommentsSection from '../../src/features/comments/CommentsSection'
import '../../src/styles/variables.css'
import '../../src/styles/global.css'
import '../../src/styles/layout.css'

const initial = await (await fetch('/fixture')).json()
export default function Host() {
  const [posts, setPosts] = useState({ [initial.post.postId]: initial.post })
  const [detail, setDetail] = useState(location.hash === '#detail')
  const post = posts[initial.post.postId]
  return <>
    <button onClick={() => { location.hash = detail ? 'feed' : 'detail'; setDetail(!detail) }}>
      {detail ? 'Feed' : 'Post detail'}
    </button>
    <VoteButtons {...post} signedIn={!!initial.viewerId}
      onVoteChange={vote => setPosts(current => ({ ...current, [vote.postId]: vote }))} />
    {detail && <CommentsSection postId={post.postId} viewerId={initial.viewerId}
      canModerate={initial.canModerate} getAuthorName={id => initial.names[id]} />}
  </>
}
createRoot(document.getElementById('root')).render(<Host />)
