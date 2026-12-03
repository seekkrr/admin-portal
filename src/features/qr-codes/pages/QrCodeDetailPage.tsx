import { useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Pencil, Power, QrCode } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { DetailList, DetailRow, Panel } from "@/components/ui/Panel";
import { ErrorState, LoadingState } from "@/components/ui/States";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { StatusPill, Tag } from "@/components/ui/StatusPill";
import { CopyText } from "@/components/ui/CopyText";
import { IdLink } from "@/components/ui/IdLink";
import { usePageTitle } from "@/hooks/usePageTitle";
import { formatDateTime } from "@/utils/date";
import { qrCodesService } from "../services/qr-codes.service";
import { qrKeys, useQrCode } from "../hooks";
import { QrCodeFormModal } from "../components/QrCodeFormModal";
import { QrPreview } from "../components/QrPreview";
import { QrStatCards } from "../components/QrStatCards";
import { QrUsersTable } from "../components/QrUsersTable";
import { AUDIENCE_HINTS, AUDIENCE_LABELS, AUDIENCE_TONE, DEACTIVATE_TEXT, PLACE_TYPE_LABELS, QR_POLL_MS, REACTIVATE_TEXT } from "../components/qrDisplay";
import type { QrCodeAdmin } from "../types";

export function QrCodeDetailPage() {
    const { qrId: param } = useParams<{ qrId: string }>();
    const qrId = param ?? "";
    const queryClient = useQueryClient();

    // A snapshot, so the 10 s refresh doesn't reset the form while editing.
    const [editing, setEditing] = useState<QrCodeAdmin | null>(null);
    const [confirmToggle, setConfirmToggle] = useState(false);

    const { data: qr, isLoading, error, refetch } = useQrCode(qrId);
    usePageTitle(qr?.name ?? null);

    const toggleMutation = useMutation({
        mutationFn: (active: boolean) => qrCodesService.update(qrId, { active }),
        onSuccess: (updated) => {
            queryClient.setQueryData(qrKeys.detail(qrId), updated);
            queryClient.invalidateQueries({ queryKey: qrKeys.all });
            toast.success(updated.active ? "QR reactivated" : "QR deactivated");
            setConfirmToggle(false);
        },
        onError: (e: Error) => {
            toast.error(e.message || "Couldn't update the QR");
            setConfirmToggle(false);
        },
    });

    if (isLoading) return <LoadingState label="Loading QR…" />;
    if (!qr) {
        return (
            <Panel>
                <ErrorState title="Couldn't load this QR" error={error ?? new Error("It may not exist.")} onRetry={error ? () => refetch() : undefined} />
                <div className="flex justify-center pb-6">
                    <ButtonLink to="/qr-codes" icon={ArrowLeft} variant="ghost">
                        Back to QR posters
                    </ButtonLink>
                </div>
            </Panel>
        );
    }

    return (
        <div className="space-y-5">
            <PageHeader
                icon={QrCode}
                title={qr.name}
                badge={<StatusPill status={qr.active ? "active" : "inactive"} tone={qr.active ? "good" : "neutral"} />}
                description={
                    <>
                        <span className="font-mono">{qr.code}</span> · {PLACE_TYPE_LABELS[qr.place_type]} · {AUDIENCE_LABELS[qr.audience]}
                        <span className="text-ink-faint"> · updates every {QR_POLL_MS / 1000} seconds</span>
                    </>
                }
                actions={
                    <>
                        <Button icon={Pencil} onClick={() => setEditing(qr)}>
                            Edit
                        </Button>
                        <Button icon={Power} variant={qr.active ? "secondary" : "primary"} onClick={() => setConfirmToggle(true)}>
                            {qr.active ? "Deactivate" : "Reactivate"}
                        </Button>
                    </>
                }
            />

            <QrStatCards stats={qr.stats} />

            <div className="grid gap-4 lg:grid-cols-3">
                <QrPreview url={qr.url} name={qr.name} code={qr.code} active={qr.active} />

                <Panel title="Details" className="lg:col-span-2">
                    <DetailList>
                        <DetailRow label="Link" value={<CopyText value={qr.url} mono truncate={false} title="Copy link" />} />
                        <DetailRow label="Code" value={<CopyText value={qr.code} mono truncate={false} />} />
                        <DetailRow label="Place type" value={PLACE_TYPE_LABELS[qr.place_type]} />
                        <DetailRow
                            label="Audience"
                            value={
                                <span className="flex flex-wrap items-center gap-2">
                                    <Tag tone={AUDIENCE_TONE[qr.audience]}>{AUDIENCE_LABELS[qr.audience]}</Tag>
                                    <span className="text-ink-muted">{AUDIENCE_HINTS[qr.audience]}</span>
                                </span>
                            }
                        />
                        <DetailRow
                            label="Linked business"
                            value={qr.business_id ? <IdLink kind="business" id={qr.business_id} label={qr.business_name ?? undefined} /> : <span className="text-ink-faint">None</span>}
                        />
                        <DetailRow label="Notes" value={qr.notes ? <span className="whitespace-pre-wrap">{qr.notes}</span> : <span className="text-ink-faint">None</span>} />
                        <DetailRow
                            label="Status"
                            value={qr.active ? "Active: scans count" : "Turned off: posters still send people to the store, but scans don't count"}
                        />
                        <DetailRow label="Created" value={formatDateTime(qr.created_at)} />
                        <DetailRow label="Updated" value={formatDateTime(qr.updated_at)} />
                        <DetailRow label="ID" value={<CopyText value={qr.id} mono truncate={false} />} />
                    </DetailList>
                </Panel>
            </div>

            <QrUsersTable qrId={qr.id} qrCode={qr.code} />

            <QrCodeFormModal open={!!editing} qr={editing} onClose={() => setEditing(null)} />

            <ConfirmDialog
                open={confirmToggle}
                tone={qr.active ? "warning" : "primary"}
                title={qr.active ? `Deactivate "${qr.name}"?` : `Reactivate "${qr.name}"?`}
                description={qr.active ? DEACTIVATE_TEXT : REACTIVATE_TEXT}
                confirmLabel={qr.active ? "Deactivate" : "Reactivate"}
                onConfirm={() => toggleMutation.mutate(!qr.active)}
                onCancel={() => setConfirmToggle(false)}
                isPending={toggleMutation.isPending}
            />
        </div>
    );
}
