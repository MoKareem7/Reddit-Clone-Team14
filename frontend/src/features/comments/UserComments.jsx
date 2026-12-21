import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../shared/api/client";
import "./comments.css";

// Profile Comments tab: the user's actual comments, newest first.
export default function UserComments({ userId, username }) {
  const [result, setResult] = useState({ userId: null, comments: null, error: null });

  useEffect(() => {
    let cancelled = false;
    api.get(`/users/${encodeURIComponent(userId)}/comments`)
      .then((data) => !cancelled && setResult({ userId, comments: data.comments, error: null }))
      .catch((err) => !cancelled && setResult({ userId, comments: null, error: err }));
    return () => { cancelled = true; };
  }, [userId]);

  if (result.userId !== userId) return <div className="profile-loading" aria-busy="true">Loading comments…</div>;
  if (result.error) return <div className="profile-empty"><p>Couldn&apos;t load comments. {result.error.message}</p></div>;
  if (!result.comments.length) return <div className="profile-empty"><p>u/{username} hasn&apos;t commented yet</p></div>;

  return (
    <ul className="user-comments">
      {result.comments.map((comment) => (
        <li key={comment.id} className="user-comment">
          <p className="user-comment__context">
            u/{username} commented on{" "}
            <Link to={`/posts/${comment.post.id}`}>{comment.post.title}</Link>
            {comment.post.community && <> in r/{comment.post.community.name}</>}
            {" · "}{new Date(comment.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            {comment.parentCommentId && " · reply"}
          </p>
          <p className="user-comment__body">{comment.content}</p>
        </li>
      ))}
    </ul>
  );
}
