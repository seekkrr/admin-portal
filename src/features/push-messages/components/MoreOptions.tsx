import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

/** Settings most messages don't need, folded away. `summary` says what is set inside. */
export function MoreOptions({ summary, children }: { summary: string; children: ReactNode }) {
    return (
        <details className="group rounded-control border border-line">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-control px-3 py-2.5 text-sm font-medium text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 [&::-webkit-details-marker]:hidden">
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-faint transition-transform group-open:rotate-90" aria-hidden />
                More options
                <span className="min-w-0 truncate font-normal text-ink-muted">{summary}</span>
            </summary>
            <div className="space-y-4 border-t border-line p-3">{children}</div>
        </details>
    );
}
