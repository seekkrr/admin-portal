import { useQuery } from "@tanstack/react-query";
import { Drawer } from "@/components/ui/Modal";
import { EmptyState, ErrorState, SkeletonRows } from "@/components/ui/States";
import { StatusPill } from "@/components/ui/StatusPill";
import { formatDateTime } from "@/utils/date";
import { automationsService, type Automation, type AutomationSend } from "../services/automations.service";

function who(s: AutomationSend): string {
    if (s.people === null) return "Everyone";
    const more = s.people - s.names.length;
    return s.names.length ? `${s.names.join(", ")}${more > 0 ? ` +${more}` : ""}` : s.people ? `${s.people} people` : "";
}

/** The last 50 times this one came up, and what happened. */
export function HistoryDrawer({ item, onClose }: { item: Automation; onClose: () => void }) {
    const history = useQuery({ queryKey: ["push-automation-history", item.id], queryFn: () => automationsService.history(item.id), retry: false });
    return (
        <Drawer open onClose={onClose} title={item.name} subtitle="Last 50">
            {history.isLoading ? (
                <SkeletonRows rows={5} />
            ) : history.isError ? (
                <ErrorState error={history.error} onRetry={() => history.refetch()} />
            ) : !history.data?.length ? (
                <EmptyState title="Nothing yet." description="Each time it goes out shows here." />
            ) : (
                <ul className="divide-y divide-line">
                    {history.data.map((s) => (
                        <li key={s.id} className="flex items-start justify-between gap-3 py-3 text-sm first:pt-0">
                            <div className="min-w-0">
                                <p className="break-words font-medium text-ink">{who(s) || s.title || "Not sent"}</p>
                                <p className="text-ink-muted">
                                    {formatDateTime(s.at)}
                                    {s.status === "sent" && s.phones !== null && ` · ${s.phones} ${s.phones === 1 ? "phone" : "phones"}`}
                                    {s.reason && ` · ${s.reason}`}
                                </p>
                            </div>
                            <StatusPill status={s.status} />
                        </li>
                    ))}
                </ul>
            )}
        </Drawer>
    );
}
