
import {
    Ellipsis,
    Pencil,
    Trash2,
    ShieldAlert
} from "lucide-react";

export default function PostActionsMenu({
    post,
    onEdit,
    onDelete,
    onModerate
}) {

    const actions = [
        {
            label: "Edit post",
            icon: Pencil,
            allowed: post.canEdit,
            handler: onEdit
        },
        {
            label: "Delete post",
            icon: Trash2,
            allowed: post.canDelete,
            handler: onDelete
        },
        {
            label: "Remove post",
            icon: ShieldAlert,
            allowed: post.canModerate,
            handler: onModerate
        }
    ];

    const availableActions = actions.filter(
        (action) =>
            action.allowed &&
            typeof action.handler === "function"
    );

    if (availableActions.length === 0) {
        return null;
    }

    return (
        <details className="post-actions-menu">

            <summary
                className="post-actions-menu__trigger"
                aria-label="Post actions"
            >
                <Ellipsis size={20} />
            </summary>

            <div className="post-actions-menu__dropdown">

                {availableActions.map((action) => {

                    const Icon = action.icon;

                    return (
                        <button
                            key={action.label}
                            type="button"
                            className="post-actions-menu__item"
                            onClick={(event) => {
                                event.currentTarget
                                    .closest("details").open = false;

                                action.handler(post);
                            }}
                        >
                            <Icon size={18} />

                            <span>{action.label}</span>
                        </button>
                    );
                })}

            </div>

        </details>
    );
}
