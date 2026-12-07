import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { DetailList, DetailRow } from "@/components/ui/Panel";
import { StatusPill } from "@/components/ui/StatusPill";
import { humanizeStatus } from "@/components/ui/status";
import { isNotAvailable } from "@/services/admin-detail.service";
import { formatDateTime, formatRelative } from "@/utils/date";
import type { AdminInstagramConnection } from "@/types";
import { instagramAdminService, type InstagramSyncResult } from "../services/instagram-admin.service";
import { igCount as count, instagramStatus, percent } from "../instagram";

function syncOutcome(result: InstagramSyncResult | null | undefined): { ok: boolean; text: string } {
    if (result?.error === "needs_reconnect") return { ok: false, text: "Instagram stopped sharing this account. The creator needs to reconnect in the app." };
    if (result?.error === "rate_limited") return { ok: false, text: "Instagram is limiting requests. Try again in a while." };
    if (result?.error) return { ok: false, text: "Sync failed. The error is on the card." };
    if (result?.skipped) return { ok: false, text: "Instagram isn't connected, so there was nothing to sync." };
    return { ok: true, text: "Instagram numbers updated" };
}

type AdminInstagramResponse = { success?: boolean; instagram: AdminInstagramConnection | null };

interface InstagramCardProps {
    /** The creator's user id. Needed to load the connection (when not supplied) and for "Sync now". */
    userId: string | null | undefined;
    /** Sent with the creator application detail. `undefined` = not sent, so it's fetched by user id. */
    instagram: AdminInstagramConnection | null | undefined;
    /** Followers the creator typed in for their Instagram handle. */
    selfReported: number | null | undefined;
    /** The profile lists an Instagram handle (the card shows "Not connected" only then). */
    listsInstagram: boolean;
}

/**
 * The creator's Instagram connection: status, the account, followers from
 * Instagram next to the self-reported number, sync state, the 30-day numbers
 * and the status history. Staff can sync it now.
 */
export function InstagramCard({ userId, instagram, selfReported, listsInstagram }: InstagramCardProps) {
    const queryClient = useQueryClient();
    const supplied = instagram !== undefined;

    const query = useQuery({
        queryKey: ["admin-instagram", userId],
        queryFn: () => instagramAdminService.get(userId ?? ""),
        enabled: !supplied && !!userId,
        staleTime: 30_000,
        retry: (failures, error) => !isNotAvailable(error) && failures < 2,
    });

    const sync = useMutation({
        mutationFn: () => instagramAdminService.sync(userId ?? ""),
        onSuccess: (res) => {
            const outcome = syncOutcome(res.result);
            if (outcome.ok) toast.success(outcome.text);
            else toast.error(outcome.text);
            queryClient.setQueryData<AdminInstagramResponse>(["admin-instagram", userId], { success: true, instagram: res.instagram });
            // The application detail carries its own copy of the connection.
            queryClient.invalidateQueries({ queryKey: ["admin-creator-application"] });
        },
        onError: (e: Error) => toast.error(e.message || "Couldn't sync Instagram"),
    });

    // A backend without the admin Instagram routes: no card at all.
    if (!supplied && (!userId || isNotAvailable(query.error) || query.isLoading)) return null;
    if (!supplied && query.error) {
        return (
            <p className="rounded-control border border-line px-3 py-2.5 text-sm text-ink-muted">
                Couldn&apos;t load Instagram.{" "}
                <button type="button" onClick={() => query.refetch()} className="font-medium text-accent-700 hover:underline">
                    Retry
                </button>
            </p>
        );
    }

    const ig = supplied ? instagram : (query.data?.instagram ?? null);
    if (!ig && !listsInstagram) return null;

    const state = instagramStatus(ig?.status);
    const summary = ig?.summary ?? null;
    const cities = (summary?.top_cities ?? []).slice(0, 3);
    const history = [...(ig?.history ?? [])].reverse().slice(0, 8);
    const canSync = !!userId && ig?.status === "active";

    return (
        <div className="space-y-3 rounded-control border border-line px-3 py-3">
            <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Instagram</p>
                <StatusPill status={ig?.status ?? "not_connected"} label={state.label} tone={state.tone} />
                {canSync && (
                    <Button size="sm" variant="secondary" icon={RefreshCw} loading={sync.isPending} onClick={() => sync.mutate()} className="ml-auto">
                        Sync now
                    </Button>
                )}
            </div>

            {!ig ? (
                <p className="text-sm text-ink-muted">
                    The creator hasn&apos;t connected Instagram in the app.
                    {typeof selfReported === "number" ? ` ${count(selfReported)} followers, self-reported.` : ""}
                </p>
            ) : (
                <>
                    <DetailList>
                        <DetailRow
                            label="Account"
                            value={
                                ig.username ? (
                                    <span className="inline-flex flex-wrap items-center gap-2">
                                        <a
                                            href={`https://instagram.com/${encodeURIComponent(ig.username)}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 font-medium text-accent-700 hover:underline"
                                        >
                                            @{ig.username} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                                        </a>
                                        {ig.name && <span className="text-ink-muted">{ig.name}</span>}
                                    </span>
                                ) : (
                                    "—"
                                )
                            }
                        />
                        <DetailRow
                            label="Followers"
                            value={
                                <span className="inline-flex flex-wrap items-baseline gap-x-2">
                                    <span className="font-medium tabular-nums">{count(ig.followers)}</span>
                                    <span className="text-xs text-ink-muted">from Instagram</span>
                                    {typeof selfReported === "number" && (
                                        <span className="text-xs text-ink-muted" title="Typed in by the creator.">
                                            · {count(selfReported)} self-reported
                                        </span>
                                    )}
                                </span>
                            }
                        />
                        <DetailRow label="Connected" value={formatDateTime(ig.connected_at)} />
                        {ig.disconnected_at && <DetailRow label="Disconnected" value={formatDateTime(ig.disconnected_at)} />}
                        <DetailRow label="Last sync" value={ig.last_synced_at ? formatDateTime(ig.last_synced_at) : "Never"} />
                        {ig.sync_error && <DetailRow label="Sync error" value={<span className="break-words text-bad">{ig.sync_error}</span>} />}
                    </DetailList>

                    {summary && (
                        <div className="space-y-2">
                            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Last 30 days</p>
                            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {[
                                    { label: "Reach", value: count(summary.reach_30d) },
                                    { label: "Views", value: count(summary.views_30d) },
                                    { label: "Avg reel reach", value: count(summary.avg_reel_reach_30d) },
                                    { label: "Engagement", value: percent(summary.engagement_rate_30d) },
                                ].map((s) => (
                                    <div key={s.label} className="rounded-control border border-line bg-surface-muted/40 px-3 py-2">
                                        <dt className="text-[11px] text-ink-muted">{s.label}</dt>
                                        <dd className="text-sm font-semibold tabular-nums text-ink">{s.value}</dd>
                                    </div>
                                ))}
                            </dl>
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
                                    const s = instagramStatus(h.status);
                                    return (
                                        <li key={`${h.status}-${h.at ?? ""}-${i}`} className="flex flex-wrap items-center gap-2 text-xs">
                                            <StatusPill status={h.status} label={s.label} tone={s.tone} />
                                            <span className="text-ink-muted">{formatDateTime(h.at)}</span>
                                            {h.username && <span className="text-ink">@{h.username}</span>}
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
