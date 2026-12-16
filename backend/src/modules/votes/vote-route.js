import { authenticate, checkId, fail } from '../../shared/middleware/interactions.js'
import { setVote } from './vote-store.js'

export function registerVoteRoute(app) {
  app.put('/api/posts/:id/vote', authenticate, checkId, async (req, res) => {
    const value = req.body?.value
    if (![1, -1, 0].includes(value)) fail(400, 'Expected a vote of 1, -1 or 0')
    res.json(await setVote(req.params.id, req.user._id, value))
  })
}
