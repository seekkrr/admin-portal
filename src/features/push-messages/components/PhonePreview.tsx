import { Bell } from "lucide-react";

/** What the phone shows (roughly), and what a tap opens. */
export function PhonePreview({ title, body, image, opens }: { title: string; body: string; image?: string; opens: string }) {
    return (
        <div className="rounded-card border border-line bg-surface-muted p-3" aria-label="Preview">
            <div className="rounded-control bg-surface p-3 shadow-card">
                <div className="flex items-start gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-900 text-white">
                        <Bell className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-ink-faint">
                            <span className="font-semibold uppercase tracking-wide">SeekKrr</span>
                            <span>now</span>
                        </div>
                        <p className="truncate text-sm font-semibold text-ink">{title || "Title"}</p>
                        <p className="line-clamp-3 text-sm text-ink-muted">{body || "Message"}</p>
                    </div>
                </div>
                {image && <img src={image} alt="" className="mt-2.5 max-h-40 w-full rounded-lg object-cover" />}
            </div>
            <p className="mt-2 break-words px-1 text-xs text-ink-muted">Tap opens: {opens}</p>
        </div>
    );
}
