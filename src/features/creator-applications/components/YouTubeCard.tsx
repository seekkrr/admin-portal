import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { DetailList, DetailRow } from "@/components/ui/Panel";
import { StatusPill } from "@/components/ui/StatusPill";
import { humanizeStatus } from "@/components/ui/status";
import { isNotAvailable } from "@/services/admin-detail.service";
import { formatDateTime, formatRelative } from "@/utils/date";
import type { AdminYouTubeConnection } from "@/types";
import { youtubeAdminService, type YouTubeSyncResult } from "../services/youtube-admin.service";
import { percent, youtubeChannelUrl, youtubeStatus, ytCount as count } from "../youtube";

function syncOutcome(result: YouTubeSyncResult | null | undefined): { ok: boolean; text: string } {
    if (result?.error === "needs_reconnect" || result?.error === "revoked")
        return { ok: false, text: "YouTube stopped sharing this channel. The creator needs to reconnect in the app." };
    if (result?.error === "rate_limited" || result?.error === "quota_exceeded") return { ok: false, text: "YouTube is limiting requests. Try again in a while." };
    if (result?.error) return { ok: false, text: "Sync failed. The error is on the card." };
    if (result?.skipped) return { ok: false, text: "YouTube isn't connected, so there was nothing to sync." };
    return { ok: true, text: "YouTube numbers updated" };
}

type AdminYouTubeResponse = { success?: boolean; youtube: AdminYouTubeConnection | null };

interface YouTubeCardProps {
    /** The creator's user id. Needed to load the connection (when not supplied) and for "Sync now". */
    userId: string | null | undefined;
    /** Sent with the creator application detail. `undefined` = not sent, so it's fetched by user id. */
    youtube: AdminYouTubeConnection | null | undefined;
    /** Subscribers the creator typed in for their YouTube handle. */
    selfReported: number | null | undefined;
    /** The profile lists a YouTube handle (the card shows "Not connected" only then). */
    listsYouTube: boolean;
}

/**
 * The creator's YouTube connection: status, the channel, subscribers from
 * YouTube next to the self-reported number, sync state, the channel's numbers
 * and the status history. Staff can sync it now.
 *
 * Disconnecting YouTube deletes the channel's data (YouTube policy), so a
 * connection that isn't active shows its status and history but no numbers.
 */
export function YouTubeCard({ userId, youtube, selfReported, listsYouTube }: YouTubeCardProps) {
    const queryClient = useQueryClient();
    const supplied = youtube !== undefined;

    const query = useQuery({
        queryKey: ["admin-youtube", userId],
        queryFn: () => youtubeAdminService.get(userId ?? ""),
        enabled: !supplied && !!userId,
        staleTime: 30_000,
        retry: (failures, error) => !isNotAvailable(error) && failures < 2,
    });

    const sync = useMutation({
        mutationFn: () => youtubeAdminService.sync(userId ?? ""),
        onSuccess: (res) => {
            const outcome = syncOutcome(res.result);
            if (outcome.ok) toast.success(outcome.text);
            else toast.error(outcome.text);
            queryClient.setQueryData<AdminYouTubeResponse>(["admin-youtube", userId], { success: true, youtube: res.youtube });
            // The application detail carries its own copy of the connection.
            queryClient.invalidateQueries({ queryKey: ["admin-creator-application"] });
        },
        onError: (e: Error) => toast.error(e.message || "Couldn't sync YouTube"),
    });

    // A backend without the admin YouTube routes: no card at all.
    if (!supplied && (!userId || isNotAvailable(query.error) || query.isLoading)) return null;
    if (!supplied && query.error) {
        return (
            <p className="rounded-control border border-line px-3 py-2.5 text-sm text-ink-muted">
                Couldn&apos;t load YouTube.{" "}
                <button type="button" onClick={() => query.refetch()} className="font-medium text-accent-700 hover:underline">
                    Retry
                </button>
            </p>
        );
    }

    const yt = supplied ? youtube : (query.data?.youtube ?? null);
    if (!yt && !listsYouTube) return null;

    const state = youtubeStatus(yt?.status);
    const active = yt?.status === "active";
    // Not active means YouTube's data was deleted: no numbers to show.
    const summary = active ? (yt?.summary ?? null) : null;
    const countries = (summary?.top_countries ?? []).slice(0, 3);
    const cities = (summary?.top_cities ?? []).slice(0, 3);
    const history = [...(yt?.history ?? [])].reverse().slice(0, 8);
    const canSync = !!userId && active;
    const channelUrl = youtubeChannelUrl(yt?.handle, yt?.channel_id);

    return (
        <div className="space-y-3 rounded-control border border-line px-3 py-3">
            <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">YouTube</p>
                <StatusPill status={yt?.status ?? "not_connected"} label={state.label} tone={state.tone} />
                {canSync && (
                    <Button size="sm" variant="secondary" icon={RefreshCw} loading={sync.isPending} onClick={() => sync.mutate()} className="ml-auto">
                        Sync now
                    </Button>
                )}
            </div>

            {!yt ? (
                <p className="text-sm text-ink-muted">
                    The creator hasn&apos;t connected YouTube in the app.
                    {typeof selfReported === "number" ? ` ${count(selfReported)} subscribers, self-reported.` : ""}
                </p>
            ) : (
                <>
                    <DetailList>
                        <DetailRow
                            label="Channel"
                            value={
                                channelUrl ? (
                                    <span className="inline-flex flex-wrap items-center gap-2">
                                        <a
                                            href={channelUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 font-medium text-accent-700 hover:underline"
                                        >
                                            {yt.handle ? `@${yt.handle.replace(/^@/, "")}` : (yt.title ?? yt.channel_id)} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                                        </a>
                                        {yt.handle && yt.title && <span className="text-ink-muted">{yt.title}</span>}
                                    </span>
                                ) : (
                                    "—"
                                )
                            }
                        />
                        {active && (
                            <DetailRow
                                label="Subscribers"
                                value={
                                    <span className="inline-flex flex-wrap items-baseline gap-x-2">
                                        <span className="font-medium tabular-nums">{count(yt.subscribers)}</span>
                                        <span className="text-xs text-ink-muted">from YouTube</span>
                                        {typeof selfReported === "number" && (
                                            <span className="text-xs text-ink-muted" title="Typed in by the creator.">
                                                · {count(selfReported)} self-reported
                                            </span>
                                        )}
                                    </span>
                                }
                            />
                        )}
                        <DetailRow label="Connected" value={formatDateTime(yt.connected_at)} />
                        {yt.disconnected_at && <DetailRow label="Disconnected" value={formatDateTime(yt.disconnected_at)} />}
                        {active && <DetailRow label="Last sync" value={yt.last_synced_at ? formatDateTime(yt.last_synced_at) : "Never"} />}
                        {yt.sync_error && <DetailRow label="Sync error" value={<span className="break-words text-bad">{yt.sync_error}</span>} />}
                    </DetailList>

                    {!active && <p className="text-xs text-ink-muted">The channel&apos;s numbers were deleted when it stopped being connected, as YouTube requires.</p>}

                    {summary && (
                        <div className="space-y-2">
                            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Last 30 days</p>
                            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {[
                                    { label: "Views", value: count(summary.views_30d) },
                                    { label: "Watch minutes", value: count(summary.watch_minutes_30d) },
                                    { label: "Avg Short views", value: count(summary.avg_short_views) },
                                    { label: "Engagement", value: percent(summary.engagement_rate) },
                                ].map((s) => (
                                    <div key={s.label} className="rounded-control border border-line bg-surface-muted/40 px-3 py-2">
                                        <dt className="text-[11px] text-ink-muted">{s.label}</dt>
                                        <dd className="text-sm font-semibold tabular-nums text-ink">{s.value}</dd>
                                    </div>
                                ))}
                            </dl>
                            {countries.length > 0 && (
                                <p className="text-sm text-ink">
                                    <span className="text-ink-muted">Top countries: </span>
                                    {countries.map((c) => `${c.name} ${percent(c.share)}`).join(" · ")}
                                </p>
                            )}
                            {cities.length > 0 && (
                                <p className="text-sm text-ink">
                                    <span className="text-ink-muted">Top cities: </span>
                                    {cities.map((c) => `${c.name} ${percent(c.share)}`).join(" · ")}
                                </p>
                            )}
                            {summary.updated_at && <p className="text-xs text-ink-faint">Worked out {formatRelative(summary.updated_at)}</p>}
                        </div>
                    )}

                    {history.length > 0 && (
                        <div className="space-y-1.5">
                            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">History</p>
                            <ul className="space-y-1.5">
                                {history.map((h, i) => {
                                    const s = youtubeStatus(h.status);
                                    return (
                                        <li key={`${h.status}-${h.at ?? ""}-${i}`} className="flex flex-wrap items-center gap-2 text-xs">
                                            <StatusPill status={h.status} label={s.label} tone={s.tone} />
                                            <span className="text-ink-muted">{formatDateTime(h.at)}</span>
                                            {h.handle && <span className="text-ink">@{h.handle.replace(/^@/, "")}</span>}
                                            {h.reason && <span className="text-ink-faint">{humanizeStatus(h.reason)}</span>}
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
