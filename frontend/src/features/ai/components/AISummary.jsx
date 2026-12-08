import { useState } from "react";

import { Link } from "react-router-dom";

import { summarizePost } from "../api/ai.api.js";


export default function AISummary({
    postId,
    isAuthenticated = false
}) {

    const [summary, setSummary] = useState("");

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");

    const [expanded, setExpanded] = useState(false);


    async function handleSummarize() {

        if (loading) return;


        // Reuse the summary if already generated
        if (summary) {

            setExpanded(previous => !previous);

            return;
        }


        setLoading(true);
        setError("");


        try {

            const result = await summarizePost(postId);

            setSummary(result);

            setExpanded(true);

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);
        }
    }


    if (!isAuthenticated) {

        return (
            <div className="ai-summary">

                <Link to="/login">
                    Log in to summarize this post
                </Link>

            </div>
        );
    }


    return (
        <section className="ai-summary">

            <button
                type="button"
                className="ai-summary__button"
                onClick={handleSummarize}
                disabled={loading}
                aria-expanded={expanded}
            >

                {loading

                    ? "Generating summary..."

                    : summary

                        ? expanded
                            ? "Hide AI summary"
                            : "Show AI summary"

                        : "Summarize with AI"}

            </button>


            {error && (

                <p
                    className="ai-summary__error"
                    role="alert"
                >
                    {error}
                </p>

            )}


            {summary && expanded && (

                <div className="ai-summary__result">

                    <h3>AI-generated summary</h3>

                    <p>{summary}</p>

                    <small>
                        AI-generated content may contain mistakes.
                    </small>

                </div>

            )}

        </section>
    );
}