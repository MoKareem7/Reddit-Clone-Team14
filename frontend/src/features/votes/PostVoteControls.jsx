import { useState } from "react";

import { useAuth } from "../auth/AuthContext";

import VoteButtons from "./VoteButtons";


// ==================== VOTING STATE ====================

function VoteState({
    postId,
    score,
    userVote,
    signedIn,
    onSignIn
}) {

    const [vote, setVote] = useState({
        score,
        userVote
    });


    function handleVoteChange(result) {

        setVote({
            score: result.score,
            userVote: result.userVote
        });
    }


    return (
        <VoteButtons
            postId={postId}
            score={vote.score}
            userVote={vote.userVote}
            signedIn={signedIn}
            onVoteChange={handleVoteChange}
            onSignIn={onSignIn}
        />
    );
}


// ==================== AUTHENTICATED VOTE CONTROLS ====================

export default function PostVoteControls({ post }) {

    const {
        user,
        loading,
        openLogin
    } = useAuth();


    const viewerId =
        user?.id ?? user?._id ?? "guest";


    if (loading) {
        return <span>Score: {post.score}</span>;
    }


    return (
        <VoteState
            key={JSON.stringify([
                post.id,
                viewerId,
                post.score,
                post.userVote
            ])}
            postId={post.id}
            score={post.score}
            userVote={post.userVote ?? 0}
            signedIn={Boolean(user)}
            onSignIn={openLogin}
        />
    );
}