import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarClock, Trash2 } from "lucide-react";
import { IconButton } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type DataColumn } from "@/components/ui/DataTable";
import { IdLink } from "@/components/ui/IdLink";
import { StatusPill, Tag } from "@/components/ui/StatusPill";
import { businessesService } from "@/features/collabs/services/businesses.service";
import { regionsService } from "@/features/regions/services/regions.service";
import { formatDateTime, formatRelative } from "@/utils/date";
import { errorMessage } from "@/utils/errors";
import { openText } from "../openTargets";
import { countOf, isRecipientAudience } from "../recipients";
import { pushService, type PushRecipient, type ScheduledPush } from "../services/push.service";
import { usePushEvents, useScheduledPushes } from "../usePushData";
import { usePushSound } from "../usePushSound";

function RegionLabel({ id }: { id: string }) {
    const q = useQuery({
        queryKey: ["region-by-id", id],
        queryFn: () => regionsService.getById(id),
        staleTime: 5 * 60_000,
        retry: false,
    });
    return <IdLink kind="region" id={id} label={q.data?.name} />;
}

function BusinessLabel({ id }: { id: string }) {
    const q = useQuery({
        queryKey: ["collabs-business", id],
        queryFn: () => businessesService.getById(id),
        staleTime: 5 * 60_000,
        retry: false,
    });
    return <IdLink kind="business" id={id} label={q.data?.name} />;
}

/** "Everyone", the chosen people, or a region, event or business link. */
function AudienceLabel({ groupKey, recipients = [], eventTitles }: { groupKey: string; recipients?: PushRecipient[]; eventTitles: Map<string, string> }) {
    if (isRecipientAudience(groupKey)) {
        const names = recipients.map((r) => r.name);
        return (
            <span className="inline-flex flex-wrap items-center gap-1.5" title={names.join(", ")}>
                <Tag>{countOf(groupKey, names.length)}</Tag>
                <span>
                    {names.slice(0, 2).join(", ")}
                    {names.length > 2 ? ` +${names.length - 2}` : ""}
                </span>
            </span>
        );
    }
    if (groupKey === "all") return <Tag tone="brand">Everyone</Tag>;
    const [kind, id] = groupKey.split(":", 2);
    if (kind === "region" && id) {
        return (
            <span className="inline-flex flex-wrap items-center gap-1.5">
                <Tag>Region</Tag>
                <RegionLabel id={id} />
            </span>
        );
    }
    if (kind === "event" && id) {
        return (
            <span className="inline-flex flex-wrap items-center gap-1.5">
                <Tag>Event</Tag>
                <IdLink kind="event" id={id} label={eventTitles.get(id)} />
            </span>
        );
    }
    if (kind === "business" && id) {
        return (
            <span className="inline-flex flex-wrap items-center gap-1.5">
                <Tag>Business</Tag>
                <BusinessLabel id={id} />
            </span>
        );
    }
    return <span className="font-mono text-xs text-ink-muted">{groupKey}</span>;
}

/** Messages waiting to go out, with a way to cancel them. */
export function ScheduledTab() {
    const queryClient = useQueryClient();
    const scheduled = useScheduledPushes();
    const events = usePushEvents();
    const eventTitles = useMemo(() => new Map((events.data?.events ?? []).map((e) => [e.id, e.title])), [events.data]);
    const soundSetting = usePushSound();
    const soundLabel = (id: string) => soundSetting.data?.options.find((o) => o.id === id)?.label ?? id;
    const [cancelling, setCancelling] = useState<ScheduledPush | null>(null);

    const cancel = useMutation({
        mutationFn: (id: string) => pushService.cancel(id),
        onSuccess: (ok) => {
            setCancelling(null);
            queryClient.invalidateQueries({ queryKey: ["push-scheduled"] });
            if (ok) toast.success("Scheduled push cancelled");
            else toast.error("It was already sent or cancelled.");
        },
        onError: (e) => {
            setCancelling(null);
            toast.error(errorMessage(e));
        },
    });

    const columns: DataColumn<ScheduledPush>[] = [
        {
            id: "message",
            header: "Message",
            hideable: false,
            sortValue: (p) => p.title,
            className: "min-w-[14rem] max-w-[28rem]",
            cell: (p) => (
                <div className="min-w-0">
                    <div className="truncate font-medium text-ink">{p.title}</div>
                    <div className="line-clamp-2 text-xs text-ink-muted">{p.body}</div>
                </div>
            ),
        },
        { id: "audience", header: "Audience", sortValue: (p) => p.group_key, csv: (p) => (p.recipients?.length ? p.recipients.map((r) => r.name).join("; ") : p.group_key), cell: (p) => <AudienceLabel groupKey={p.group_key} recipients={p.recipients} eventTitles={eventTitles} /> },
        {
            id: "send_at",
            header: "Sends",
            sortValue: (p) => p.send_at ?? "",
            csv: (p) => formatDateTime(p.send_at),
            cell: (p) => (
                <span className="whitespace-nowrap" title={formatRelative(p.send_at)}>
                    {formatDateTime(p.send_at)}
                </span>
            ),
        },
        { id: "opens", header: "Opens", sortValue: (p) => openText(p.open), csv: (p) => openText(p.open), className: "max-w-[16rem]", cell: (p) => <span className="line-clamp-2 break-words text-ink-muted">{openText(p.open)}</span> },
        { id: "sound", header: "Sound", defaultHidden: true, sortValue: (p) => p.sound ?? "", cell: (p) => <span className="text-ink-muted">{p.sound ? soundLabel(p.sound) : "Default"}</span> },
        { id: "status", header: "Status", sortValue: (p) => p.status, cell: (p) => <StatusPill status={p.status === "pending" ? "scheduled" : p.status} /> },
        {
            id: "created",
            header: "Created",
            defaultHidden: true,
            sortValue: (p) => p.created_at ?? "",
            csv: (p) => formatDateTime(p.created_at),
            cell: (p) => <span className="text-ink-muted">{formatDateTime(p.created_at)}</span>,
        },
    ];

    return (
        <>
            <DataTable
                label="Scheduled messages"
                rows={scheduled.data ?? []}
                columns={columns}
                rowKey={(p) => p.id}
                isLoading={scheduled.isLoading}
                isFetching={scheduled.isFetching && !!scheduled.data}
                error={scheduled.error}
                onRetry={() => scheduled.refetch()}
                empty={{ icon: CalendarClock, title: "Nothing scheduled.", description: "Pushes you schedule show here until they go out." }}
                rowActions={(p) => (
                    <IconButton icon={Trash2} size="sm" label={`Cancel "${p.title}"`} className="hover:bg-bad-soft hover:text-bad" onClick={() => setCancelling(p)} />
                )}
                storageKey="push-scheduled"
                summary={scheduled.data ? `${scheduled.data.length} scheduled` : undefined}
                card={{ title: (p) => p.title, subtitle: (p) => p.body, fields: ["audience", "send_at", "opens"] }}
            />
            <ConfirmDialog
                open={!!cancelling}
                title="Cancel this scheduled push?"
                description={cancelling ? `"${cancelling.title}" won't be sent on ${formatDateTime(cancelling.send_at)}.` : undefined}
                confirmLabel="Cancel push"
                cancelLabel="Keep it"
                tone="danger"
                isPending={cancel.isPending}
                onConfirm={() => cancelling && cancel.mutate(cancelling.id)}
                onCancel={() => setCancelling(null)}
            />
        </>
    );
}
