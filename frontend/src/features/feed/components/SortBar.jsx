
import { Clock, TrendingUp, List, LayoutGrid } from "lucide-react";

import "../feed.css";

const sortOptions = [
    {
        value: "new",
        label: "New",
        icon: Clock
    },
    {
        value: "top",
        label: "Top",
        icon: TrendingUp
    }
];

export default function SortBar({
    sort,
    onSortChange,
    compact,
    onToggleView
}) {
    return (
        <div
            className="sort-bar"
            role="group"
            aria-label="Sort posts"
        >
            {sortOptions.map((option) => {
                const Icon = option.icon;

                return (
                    <button
                        key={option.value}
                        type="button"
                        className={`sort-bar__button ${
                            sort === option.value
                                ? "sort-bar__button--active"
                                : ""
                        }`}
                        aria-pressed={sort === option.value}
                        onClick={() =>
                            onSortChange(option.value)
                        }
                    >
                        <Icon size={18} />
                        <span>{option.label}</span>
                    </button>
                );
            })}
            <button
                type="button"
                className="sort-bar__button sort-bar__view"
                aria-label="Compact view"
                aria-pressed={compact}
                title={compact ? "Switch to card view" : "Switch to compact view"}
                onClick={onToggleView}
            >
                {compact ? <LayoutGrid size={18} /> : <List size={18} />}
                <span>{compact ? "Cards" : "Compact"}</span>
            </button>
        </div>
    );
}
