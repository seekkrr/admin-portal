import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, Plus, QrCode } from "lucide-react";
import { Button, IconButton } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { FilterBar } from "@/components/ui/FilterBar";
import { DataTable, type DataColumn } from "@/components/ui/DataTable";
import { StatusPill, Tag } from "@/components/ui/StatusPill";
import { useDebouncedUrlInput, useUrlState } from "@/hooks/useUrlState";
import { formatDateTime, formatRelative } from "@/utils/date";
import { useQrCodes } from "../hooks";
import { QrCodeFormModal } from "../components/QrCodeFormModal";
import { AUDIENCE_LABELS, AUDIENCE_TONE, n, PLACE_TYPE_LABELS, QR_POLL_MS } from "../components/qrDisplay";
import type { QrCodeAdmin } from "../types";

/** A count, with the split after it in grey ("12 (8 / 4)"). */
function CountWithSplit({ value, split, title }: { value: number; split?: string; title?: string }) {
    return (
        <span className="whitespace-nowrap tabular-nums" title={title}>
            <span className="font-medium text-ink">{n(value)}</span>
            {split && <span className="text-ink-faint"> ({split})</span>}
        </span>
    );
}

const count = (value: number) => <span className="tabular-nums text-ink">{n(value)}</span>;

/**
 * QR posters (People): one QR per poster at a cafe, stay or business, with
 * live counts of scans, installs and logins. Admin roles only.
 */
export function QrCodesPage() {
    const navigate = useNavigate();
    const { state, set, reset } = useUrlState({ search: "" });
    const [searchInput, setSearchInput] = useDebouncedUrlInput(state.search, (search) => set({ search }, { replace: true }));
    const [showCreate, setShowCreate] = useState(false);

    const { data, isLoading, isFetching, isPlaceholderData, error, refetch } = useQrCodes(state.search);
    const items = data ?? [];

    const columns: DataColumn<QrCodeAdmin>[] = [
        {
            id: "name",
            header: "Name",
            hideable: false,
            className: "min-w-[12rem]",
            sortValue: (q) => q.name,
            cell: (q) => (
                <div className="min-w-0">
                    <Link to={`/qr-codes/${q.id}`} className="font-medium text-ink hover:text-accent-700 hover:underline">
                        {q.name}
                    </Link>
                    <div className="font-mono text-xs text-ink-faint">{q.code}</div>
                </div>
            ),
        },
        { id: "code", header: "Code", defaultHidden: true, sortValue: (q) => q.code, cell: (q) => <span className="font-mono text-xs">{q.code}</span> },
        {
            id: "place",
            header: "Place type",
            sortValue: (q) => q.place_type,
            csv: (q) => PLACE_TYPE_LABELS[q.place_type],
            cell: (q) => <Tag>{PLACE_TYPE_LABELS[q.place_type]}</Tag>,
        },
        {
            id: "audience",
            header: "Audience",
            sortValue: (q) => q.audience,
            csv: (q) => AUDIENCE_LABELS[q.audience],
            cell: (q) => <Tag tone={AUDIENCE_TONE[q.audience]}>{AUDIENCE_LABELS[q.audience]}</Tag>,
        },
        {
            id: "scans",
            header: "Scanned",
            align: "right",
            sortValue: (q) => q.stats.scans_total,
            cell: (q) => (
                <CountWithSplit
                    value={q.stats.scans_total}
                    title={`Android ${n(q.stats.scans_android)} · iPhone ${n(q.stats.scans_ios)} · desktop ${n(q.stats.scans_desktop)}`}
                />
            ),
        },
        { id: "had_app", header: "Already had the app", align: "right", sortValue: (q) => q.stats.already_installed, cell: (q) => count(q.stats.already_installed) },
        { id: "installed", header: "Installed through this QR", align: "right", sortValue: (q) => q.stats.installed_via_qr, cell: (q) => count(q.stats.installed_via_qr) },
        { id: "not_installed", header: "Didn't install", align: "right", sortValue: (q) => q.stats.not_installed, cell: (q) => count(q.stats.not_installed) },
        {
            id: "logins",
            header: "Logged in (new / existing)",
            align: "right",
            sortValue: (q) => q.stats.logins_total,
            csv: (q) => `${q.stats.logins_total} (${q.stats.new_users} / ${q.stats.existing_users})`,
            cell: (q) => <CountWithSplit value={q.stats.logins_total} split={`${n(q.stats.new_users)} / ${n(q.stats.existing_users)}`} />,
        },
        {
            id: "creators",
            header: "Applied as creator",
            align: "right",
            sortValue: (q) => q.stats.creator_applied,
            csv: (q) => `${q.stats.creator_applied} (${q.stats.creator_approved} approved)`,
            cell: (q) => (
                <CountWithSplit
                    value={q.stats.creator_applied}
                    split={q.stats.creator_approved ? `${n(q.stats.creator_approved)} approved` : undefined}
                />
            ),
        },
        {
            id: "active",
            header: "Active",
            sortValue: (q) => q.active,
            csv: (q) => (q.active ? "active" : "inactive"),
            cell: (q) => <StatusPill status={q.active ? "active" : "inactive"} tone={q.active ? "good" : "neutral"} />,
        },
        {
            id: "last_scan",
            header: "Last scan",
            sortValue: (q) => q.stats.last_scan_at ?? "",
            csv: (q) => (q.stats.last_scan_at ? formatDateTime(q.stats.last_scan_at) : ""),
            cell: (q) => (
                <span className="whitespace-nowrap text-ink-muted" title={q.stats.last_scan_at ? formatDateTime(q.stats.last_scan_at) : undefined}>
                    {q.stats.last_scan_at ? formatRelative(q.stats.last_scan_at) : "Never"}
                </span>
            ),
        },
    ];

    return (
        <div className="space-y-5">
            <PageHeader
                icon={QrCode}
                title="QR posters"
                description={
                    <>
                        Posters at cafes, stays and businesses: who scanned, installed and logged in
                        <span className="text-ink-faint"> · updates every {QR_POLL_MS / 1000} seconds</span>
                    </>
                }
                primaryAction={
                    <Button variant="primary" icon={Plus} onClick={() => setShowCreate(true)}>
                        New QR
                    </Button>
                }
            />

            <FilterBar
                search={{ value: searchInput, onChange: setSearchInput, placeholder: "Search by name or code…", label: "Search QR posters" }}
                onReset={() => {
                    setSearchInput("");
                    reset();
                }}
            />

            <DataTable
                label="QR posters"
                rows={items}
                columns={columns}
                rowKey={(q) => q.id}
                isLoading={isLoading && !data}
                // Dim only while a new search loads, not on every 10 s refresh.
                isFetching={isFetching && isPlaceholderData}
                error={error}
                onRetry={() => refetch()}
                empty={{
                    icon: QrCode,
                    title: state.search ? "No QR posters match this search." : "No QR posters yet.",
                    description: state.search ? "Try another name or code." : "Make one for each poster, then download it to print.",
                    action: !state.search && (
                        <Button variant="primary" size="sm" icon={Plus} onClick={() => setShowCreate(true)}>
                            New QR
                        </Button>
                    ),
                }}
                onRowClick={(q) => navigate(`/qr-codes/${q.id}`)}
                rowActions={(q) => <IconButton icon={Eye} size="sm" label={`View ${q.name}`} onClick={() => navigate(`/qr-codes/${q.id}`)} />}
                storageKey="qr-codes"
                exportName="qr-posters"
                summary={data ? `${n(items.length)} QR ${items.length === 1 ? "poster" : "posters"}` : undefined}
                card={{
                    title: (q) => q.name,
                    subtitle: (q) => `${PLACE_TYPE_LABELS[q.place_type]} · ${AUDIENCE_LABELS[q.audience]} · ${q.code}`,
                    fields: ["scans", "installed", "logins", "active"],
                }}
            />

            <QrCodeFormModal open={showCreate} qr={null} onClose={() => setShowCreate(false)} onCreated={(qr) => navigate(`/qr-codes/${qr.id}`)} />
        </div>
    );
}
