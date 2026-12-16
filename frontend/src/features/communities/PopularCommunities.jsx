import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";
import { discoverCommunities } from "./communitiesApi";

import "./communities.css";

export default function PopularCommunities() {

    const { user, loading: authLoading } = useAuth();

    const [result, setResult] = useState(null);
    const [revision, setRevision] = useState(0);


    // ==================== FETCH POPULAR COMMUNITIES ====================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        discoverCommunities({
            topic: "all",
            page: 1,
            limit: 5,
            signal: controller.signal
        })
            .then(data => {

                if (!controller.signal.aborted) {

                    setResult({
                        user,
                        revision,
                        communities: data.communities
                    });
                }
            })
            .catch(error => {

                if (!controller.signal.aborted) {

                    setResult({
                        user,
                        revision,
                        error: error.message
                    });
                }
            });

        return () => controller.abort();

    }, [user, authLoading, revision]);


    const current =
        result?.user === user &&
        result?.revision === revision
            ? result
            : null;


    // ==================== RIGHT SIDEBAR ====================

    return (
        <section className="community-discovery">

            <h3>Popular communities</h3>

            {authLoading || !current ? (

                <p role="status">Loading communities...</p>

            ) : current.error ? (

                <div role="alert">

                    <p className="community-error">
                        {current.error}
                    </p>

                    <button
                        type="button"
                        className="community-retry-button"
                        onClick={() => setRevision(n => n + 1)}
                    >
                        Try again
                    </button>

                </div>

            ) : current.communities.length === 0 ? (

                <p>No communities found.</p>

            ) : (

                <ul>

                    {current.communities.map((community, index) => (

                        <li key={community.id}>

                            <Link
                                to={`/communities/${community.id}`}
                                className="discovery-community-link"
                            >

                                <span className="discovery-rank">
                                    {index + 1}
                                </span>

                                {community.iconUrl ? (

                                    <img
                                        src={community.iconUrl}
                                        alt=""
                                    />

                                ) : (

                                    <span className="community-placeholder">
                                        {community.name[0].toUpperCase()}
                                    </span>

                                )}

                                <span>

                                    <strong>
                                        r/{community.name}
                                    </strong>

                                    <small>
                                        {community.memberCount.toLocaleString()}{" "}
                                        {community.memberCount === 1
                                            ? "member"
                                            : "members"}
                                    </small>

                                </span>

                            </Link>

                        </li>

                    ))}

                </ul>

            )}

            <Link
                to="/communities"
                className="discovery-browse-link"
            >
                Explore communities →
            </Link>

        </section>
    );
}