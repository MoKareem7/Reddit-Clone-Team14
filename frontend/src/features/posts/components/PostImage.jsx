import { useState } from "react";

export default function PostImage({ imageUrl, title }) {

    const [failed, setFailed] = useState(false);

    if (!imageUrl || failed) {
        return null;
    }

    return (
        <div className="post-image">

            <img
                className="post-image__background"
                src={imageUrl}
                alt=""
                aria-hidden="true"
            />

            <img
                className="post-image__main"
                src={imageUrl}
                alt={`Image attached to ${title}`}
                loading="lazy"
                onError={() => setFailed(true)}
            />

        </div>
    );
}