
import { Clock, TrendingUp } from "lucide-react";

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
    onSortChange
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
        </div>
    );
}
