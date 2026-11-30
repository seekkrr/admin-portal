import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Users } from "lucide-react";
import { DataTable, type DataColumn } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { StatusPill, Tag } from "@/components/ui/StatusPill";
import { CopyText } from "@/components/ui/CopyText";
import { formatDate, formatDateTime } from "@/utils/date";
import { useQrCodeUsers } from "../hooks";
import { applicationLabel, METHOD_HINTS, methodLabel, n } from "./qrDisplay";
import type { QrApplicationStatus, QrCodeUser, QrMethod } from "../types";

const PER_PAGE = 25;

function ApplicationCell({ status }: { status: QrApplicationStatus }) {
    const label = applicationLabel(status);
    if (!label) return <span className="text-ink-faint">—</span>;
    return <StatusPill status={status} label={label} />;
}

/** People who logged in through this QR, newest first. */
export function QrUsersTable({ qrId, qrCode }: { qrId: string; qrCode: string }) {
    const navigate = useNavigate();
    const [page, setPage] = useState(1);
    const { data, isLoading, isFetching, isPlaceholderData, error, refetch } = useQrCodeUsers(qrId, page, PER_PAGE);

    const users = data?.items ?? [];
    const total = data?.total ?? 0;

    const columns: DataColumn<QrCodeUser>[] = [
        {
            id: "name",
            header: "Name",
            hideable: false,
            className: "min-w-[10rem]",
            sortValue: (u) => u.name ?? u.email ?? "",
            csv: (u) => u.name ?? "",
            cell: (u) =>
                u.user_id ? (
                    <Link to={`/users/${encodeURIComponent(u.user_id)}`} className="font-medium text-ink hover:text-accent-700 hover:underline">
                        {u.name || u.email || "Unnamed"}
                    </Link>
                ) : (
                    <span className="font-medium text-ink">{u.name || "Unnamed"}</span>
                ),
        },
        { id: "email", header: "Email", sortValue: (u) => u.email ?? "", className: "max-w-[240px]", cell: (u) => <CopyText value={u.email} title="Copy email" /> },
        {
            id: "type",
            header: "New or existing",
            sortValue: (u) => (u.new_user ? "new" : "existing"),
            csv: (u) => (u.new_user ? "New" : "Existing"),
            cell: (u) => (u.new_user ? <Tag tone="good">New</Tag> : <Tag>Existing</Tag>),
        },
        {
            id: "method",
            header: "Came via",
            sortValue: (u) => methodLabel(u.method),
            csv: (u) => methodLabel(u.method),
            cell: (u) => (
                <span className="whitespace-nowrap text-ink" title={METHOD_HINTS[u.method as QrMethod]}>
                    {methodLabel(u.method)}
                </span>
            ),
        },
        {
            id: "creator",
            header: "Creator",
            sortValue: (u) => u.creator_status,
            csv: (u) => applicationLabel(u.creator_status) ?? "",
            cell: (u) => <ApplicationCell status={u.creator_status} />,
        },
        {
            id: "business",
            header: "Business",
            sortValue: (u) => u.business_status,
            csv: (u) => applicationLabel(u.business_status) ?? "",
            cell: (u) => <ApplicationCell status={u.business_status} />,
        },
        {
            id: "joined",
            header: "Joined",
            sortValue: (u) => u.joined_at ?? "",
            csv: (u) => formatDate(u.joined_at),
            cell: (u) => <span className="whitespace-nowrap text-ink-muted">{formatDate(u.joined_at)}</span>,
        },
        {
            id: "attributed",
            header: "Logged in",
            sortValue: (u) => u.attributed_at ?? "",
            csv: (u) => formatDateTime(u.attributed_at),
            cell: (u) => <span className="whitespace-nowrap text-ink-muted">{formatDateTime(u.attributed_at)}</span>,
        },
    ];

    return (
        <section className="space-y-3" aria-labelledby="qr-users">
            <h2 id="qr-users" className="flex items-center gap-2 text-base font-semibold text-ink">
                <Users className="h-4 w-4 text-accent-600" aria-hidden />
                People who logged in through this QR
            </h2>
            <DataTable
                label="People who logged in through this QR"
                rows={users}
                columns={columns}
                rowKey={(u) => u.user_id || `${u.email ?? ""}-${u.attributed_at ?? ""}`}
                isLoading={isLoading}
                // Only dim while a new page loads, not on every 10 s refresh.
                isFetching={isFetching && isPlaceholderData}
                error={error}
                onRetry={() => refetch()}
                empty={{ icon: Users, title: "Nobody has logged in through this QR yet." }}
                onRowClick={(u) => {
                    if (u.user_id) navigate(`/users/${encodeURIComponent(u.user_id)}`);
                }}
                storageKey="qr-code-users"
                exportName={`qr-${qrCode}-users`}
                summary={data ? `${users.length} of ${n(total)}` : undefined}
                card={{
                    title: (u) => u.name || u.email || "Unnamed",
                    subtitle: (u) => u.email,
                    fields: ["type", "method", "creator", "attributed"],
                }}
                footer={
                    data && <Pagination page={page} totalPages={Math.max(1, Math.ceil(total / PER_PAGE))} total={total} pageSize={PER_PAGE} onPageChange={setPage} />
                }
            />
        </section>
    );
}
