import { Info } from "lucide-react";
import { DetailList, DetailRow, Panel } from "@/components/ui/Panel";
import { IdLink } from "@/components/ui/IdLink";
import { Tag } from "@/components/ui/StatusPill";
import { formatDateTime } from "@/utils/date";
import type { MarkerApplicationDetail } from "@/types";

/** Sent details that already have a field on the other tabs. */
const SHOWN = new Set(["website_url", "contact", "map_url", "min_expense", "max_expense", "opens_at", "closes_at", "tags", "media", "photos"]);

function When({ at, by }: { at: string | null; by: string | null }) {
    return (
        <span className="flex flex-wrap items-center gap-2">
            {formatDateTime(at)}
            {by && (
                <>
                    <span className="text-ink-faint">by</span>
                    <IdLink kind="user" id={by} />
                </>
            )}
        </span>
    );
}

/** Who asked for the place, when, what we decided, and anything else they sent. */
export function RequestInfoTab({ application }: { application: MarkerApplicationDetail }) {
    const rest = Object.entries(application.additional_info ?? {}).filter(([k]) => !SHOWN.has(k));
    return (
        <Panel title="Request" icon={Info}>
            <DetailList>
                <DetailRow label="Submitted by" value={<IdLink kind="user" id={application.user_id} />} />
                <DetailRow label="Submitted" value={formatDateTime(application.created_at)} />
                {application.status === "approved" && <DetailRow label="Approved" value={<When at={application.approved_at} by={application.approved_by} />} />}
                {application.status === "rejected" && (
                    <>
                        <DetailRow label="Rejected" value={<When at={application.rejected_at} by={application.rejected_by} />} />
                        <DetailRow label="Reason" value={application.rejection_reason || "—"} />
                    </>
                )}
                {rest.length > 0 && (
                    <DetailRow
                        label="Other details sent"
                        value={
                            <span className="flex flex-wrap gap-1.5">
                                {rest.map(([k, v]) => (
                                    <Tag key={k} className="whitespace-normal">
                                        <span className="capitalize text-ink-muted">{k.replace(/_/g, " ")}:</span>
                                        {typeof v === "object" ? JSON.stringify(v) : String(v)}
                                    </Tag>
                                ))}
                            </span>
                        }
                    />
                )}
            </DetailList>
        </Panel>
    );
}
