import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, CheckCircle, ExternalLink, Trash2, UserPlus, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { StatusPill, Tag } from "@/components/ui/StatusPill";
import { SectionHeading } from "@/components/ui/PageHeader";
import { DetailList, DetailRow } from "@/components/ui/Panel";
import { CopyText } from "@/components/ui/CopyText";
import { IdLink } from "@/components/ui/IdLink";
import { formatDateTime } from "@/utils/date";
import { DetailApiError } from "@/services/admin-detail.service";
import { Notice } from "@/features/collabs/components/AdminBits";
import { INSTAGRAM_NOT_CONNECTED, YOUTUBE_NOT_CONNECTED, creatorApplicationsService } from "../services/creator-applications.service";
import { youtubeChannelUrl } from "../youtube";
import { CreatorProfileSection } from "./CreatorProfileSection";
import type { CreatorApplication } from "@/types";

interface ApplicationDetailModalProps {
    open: boolean;
    application: CreatorApplication | null;
    onClose: () => void;
}

/** Review one creator application: approve, reject with a reason, or delete. */
export function ApplicationDetailModal({ open, application, onClose }: ApplicationDetailModalProps) {
    const queryClient = useQueryClient();
    const [confirm, setConfirm] = useState<"reject" | "delete" | "approve_anyway" | null>(null);
    // Connections the server said are missing when it refused an approve (what
    // this modal showed may have been out of date), for this application.
    const [refused, setRefused] = useState<{ id: string; instagram: boolean; youtube: boolean } | null>(null);

    const done = (message: string) => {
        toast.success(message);
        queryClient.invalidateQueries({ queryKey: ["admin-creator-applications"] });
        setConfirm(null);
        onClose();
    };

    const approveMutation = useMutation({
        mutationFn: ({ id, skipInstagramCheck, skipYouTubeCheck }: { id: string; skipInstagramCheck: boolean; skipYouTubeCheck: boolean }) =>
            creatorApplicationsService.approveApplication(id, { skipInstagramCheck, skipYouTubeCheck }),
        onSuccess: () => done("Application approved"),
        onError: (err: Error, { id }) => {
            // Blocked because the applicant lists Instagram or YouTube without
            // connecting it (what this modal showed may be out of date): offer
            // "Approve anyway".
            if (err instanceof DetailApiError && (err.code === INSTAGRAM_NOT_CONNECTED || err.code === YOUTUBE_NOT_CONNECTED)) {
                const instagram = err.code === INSTAGRAM_NOT_CONNECTED;
                queryClient.invalidateQueries({ queryKey: ["admin-creator-application", id] });
                setRefused((prev) => {
                    const base = prev?.id === id ? prev : { id, instagram: false, youtube: false };
                    return instagram ? { ...base, instagram: true } : { ...base, youtube: true };
                });
                setConfirm("approve_anyway");
                return;
            }
            toast.error(err.message || "Failed to approve application");
        },
    });

    const rejectMutation = useMutation({
        mutationFn: ({ id, reason }: { id: string; reason?: string }) => creatorApplicationsService.rejectApplication(id, reason),
        onSuccess: () => done("Application rejected"),
        onError: (err: Error) => toast.error(err.message || "Failed to reject application"),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) => creatorApplicationsService.deleteApplication(id),
        onSuccess: () => done("Application deleted"),
        onError: (err: Error) => toast.error(err.message || "Failed to delete application"),
    });

    // The list row carries a name and some links. What the applicant actually
    // filled in -- bio, niches, travel styles, languages, portfolio, follower
    // counts -- only comes back from the detail endpoint, so fetch it when the
    // modal opens. Null for a website application and on a backend that
    // predates the field, and then the section simply doesn't render.
    const appId = application?.id;
    const { data: detail } = useQuery({
        queryKey: ["admin-creator-application", appId],
        queryFn: () => creatorApplicationsService.getApplication(appId ?? ""),
        enabled: open && !!appId,
        staleTime: 30_000,
    });
    const profile = detail?.creator_profile ?? null;
    const igCheck = detail?.instagram_check ?? null;
    const ytCheck = detail?.youtube_check ?? null;

    if (!application) return null;

    const canAction = application.status === "pending" || application.status === "verifying";
    const isBusy = approveMutation.isPending || rejectMutation.isPending || deleteMutation.isPending;
    // Connecting Instagram is required and this applicant lists it without having connected it.
    const instagramBlocks = canAction && !!igCheck?.required && igCheck.has_instagram && !igCheck.connected;
    // The same for YouTube.
    const youtubeBlocks = canAction && !!ytCheck?.required && ytCheck.has_youtube && !ytCheck.connected;
    const refusedHere = refused?.id === application.id ? refused : null;
    const missingInstagram = instagramBlocks || !!refusedHere?.instagram;
    const missingYouTube = youtubeBlocks || !!refusedHere?.youtube;
    const missingNames = [missingInstagram && "Instagram", missingYouTube && "YouTube"].filter(Boolean).join(" and ");
    const ytChannelUrl = youtubeChannelUrl(ytCheck?.handle, ytCheck?.channel_id);

    return (
        <>
            <Modal
                open={open}
                onClose={onClose}
                dismissible={!isBusy}
                icon={UserPlus}
                title="Review application"
                description={
                    <span className="flex flex-wrap items-center gap-2">
                        {application.name}
                        <StatusPill status={application.status} />
                    </span>
                }
                size="lg"
                footer={
                    <>
                        <Button variant="ghost" icon={Trash2} onClick={() => setConfirm("delete")} disabled={isBusy} className="text-bad hover:bg-bad-soft hover:text-bad sm:mr-auto">
                            Delete
                        </Button>
                        {canAction ? (
                            <>
                                <Button variant="secondary" icon={XCircle} onClick={() => setConfirm("reject")} disabled={isBusy}>
                                    Reject
                                </Button>
                                {instagramBlocks || youtubeBlocks ? (
                                    <Button variant="primary" icon={CheckCircle} onClick={() => setConfirm("approve_anyway")} disabled={isBusy}>
                                        Approve anyway
                                    </Button>
                                ) : (
                                    <Button
                                        variant="primary"
                                        icon={CheckCircle}
                                        onClick={() => approveMutation.mutate({ id: application.id, skipInstagramCheck: false, skipYouTubeCheck: false })}
                                        loading={approveMutation.isPending}
                                        disabled={isBusy}
                                    >
                                        Approve
                                    </Button>
                                )}
                            </>
                        ) : (
                            <Button variant="secondary" onClick={onClose}>
                                Close
                            </Button>
                        )}
                    </>
                }
            >
                {application.status === "rejected" && application.rejection_reason && (
                    <div className="rounded-control border border-bad-line bg-bad-soft px-3 py-2.5 text-sm text-bad">
                        <span className="font-medium">Rejected:</span> {application.rejection_reason}
                    </div>
                )}

                {instagramBlocks && (
                    <Notice tone="warn" title="Instagram isn't connected">
                        This applicant lists Instagram but hasn&apos;t connected it in the app, and connecting is required. Ask them to connect it, or
                        approve anyway.
                    </Notice>
                )}

                {youtubeBlocks && (
                    <Notice tone="warn" title="YouTube isn't connected">
                        This applicant lists YouTube but hasn&apos;t connected it in the app, and connecting is required. Ask them to connect it, or approve
                        anyway.
                    </Notice>
                )}

                <section className="space-y-3">
                    <SectionHeading>Applicant</SectionHeading>
                    <DetailList>
                        <DetailRow label="Name" value={application.name} />
                        <DetailRow
                            label="Email"
                            value={
                                application.email ? (
                                    <CopyText value={application.email} title="Copy email" />
                                ) : application.contact_email ? (
                                    <span className="inline-flex flex-wrap items-center gap-2">
                                        <CopyText value={application.contact_email} title="Copy email" />
                                        <span className="text-xs text-ink-muted">Typed in by the applicant, not verified</span>
                                    </span>
                                ) : (
                                    "Not shared"
                                )
                            }
                        />
                        <DetailRow label="Source" value={application.source === "app" ? "SeekKrr app (Become a Creator)" : "Website"} />
                        {application.applicant_user_id && (
                            <DetailRow label="Applicant" value={<IdLink kind="user" id={application.applicant_user_id} />} />
                        )}
                        {igCheck && (
                            <DetailRow
                                label="Instagram"
                                value={
                                    igCheck.connected ? (
                                        <span className="inline-flex flex-wrap items-center gap-2">
                                            <Tag tone="good">
                                                <BadgeCheck className="h-3 w-3" aria-hidden /> Connected
                                            </Tag>
                                            {igCheck.username && (
                                                <a
                                                    href={`https://instagram.com/${encodeURIComponent(igCheck.username)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="font-medium text-accent-700 hover:underline"
                                                >
                                                    @{igCheck.username}
                                                </a>
                                            )}
                                        </span>
                                    ) : (
                                        <span className="inline-flex flex-wrap items-center gap-2">
                                            <Tag tone={instagramBlocks ? "warn" : "neutral"}>Not connected</Tag>
                                            {igCheck.has_instagram && <span className="text-xs text-ink-muted">Listed on the application</span>}
                                        </span>
                                    )
                                }
                            />
                        )}
                        {ytCheck && (
                            <DetailRow
                                label="YouTube"
                                value={
                                    ytCheck.connected ? (
                                        <span className="inline-flex flex-wrap items-center gap-2">
                                            <Tag tone="good">
                                                <BadgeCheck className="h-3 w-3" aria-hidden /> Connected
                                            </Tag>
                                            {ytChannelUrl && (
                                                <a href={ytChannelUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-accent-700 hover:underline">
                                                    {ytCheck.handle ? `@${ytCheck.handle.replace(/^@/, "")}` : "Channel"}
                                                </a>
                                            )}
                                        </span>
                                    ) : (
                                        <span className="inline-flex flex-wrap items-center gap-2">
                                            <Tag tone={youtubeBlocks ? "warn" : "neutral"}>Not connected</Tag>
                                            {ytCheck.has_youtube && <span className="text-xs text-ink-muted">Listed on the application</span>}
                                        </span>
                                    )
                                }
                            />
                        )}
                        <DetailRow label="Phone" value={application.phone || "Not provided"} />
                        <DetailRow label="Applied" value={formatDateTime(application.applied_at)} />
                        {application.actioned_at && <DetailRow label="Decided" value={formatDateTime(application.actioned_at)} />}
                        {application.admin_id && <DetailRow label="Decided by" value={<IdLink kind="user" id={application.admin_id} />} />}
                        {application.used_by_user_id && <DetailRow label="Became creator" value={<IdLink kind="user" id={application.used_by_user_id} />} />}
                        <DetailRow label="Application ID" value={<CopyText value={application.id} mono truncate={false} />} />
                    </DetailList>
                </section>

                {!profile && application.social_links?.length > 0 && (
                    <section className="space-y-3">
                        <SectionHeading>Social links ({application.social_links.length})</SectionHeading>
                        <ul className="space-y-2">
                            {application.social_links.map((link, idx) => (
                                <li key={idx}>
                                    <a
                                        href={link.startsWith("http") ? link : "https://" + link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-2 rounded-control border border-line px-3 py-2.5 text-sm text-ink transition-colors hover:border-accent-300 hover:bg-accent-50/40"
                                    >
                                        <ExternalLink className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
                                        <span className="min-w-0 flex-1 truncate font-medium">{link.replace(/^https?:\/\/(www\.)?/, "")}</span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {profile && <CreatorProfileSection profile={profile} userId={application.applicant_user_id} />}
            </Modal>

            <ConfirmDialog
                open={open && confirm === "reject"}
                title="Reject application?"
                description={`${application.name} is told their application was not approved.`}
                level="reason"
                reasonLabel="Reason for rejection"
                reasonPlaceholder="e.g. Does not meet the minimum follower requirement…"
                confirmLabel="Reject"
                tone="danger"
                isPending={rejectMutation.isPending}
                onConfirm={(reason) => rejectMutation.mutate({ id: application.id, reason: reason || undefined })}
                onCancel={() => setConfirm(null)}
            />

            <ConfirmDialog
                open={open && confirm === "approve_anyway"}
                title={`Approve without ${missingNames || "Instagram"}?`}
                description={`${application.name} lists ${missingNames || "Instagram"} but hasn't connected ${missingInstagram && missingYouTube ? "them" : "it"}, so we can't confirm the ${missingInstagram && missingYouTube ? "accounts are" : "account is"} theirs.`}
                confirmLabel="Approve anyway"
                tone="warning"
                isPending={approveMutation.isPending}
                onConfirm={() =>
                    approveMutation.mutate({
                        id: application.id,
                        // Skip only what staff were shown missing; another refusal reopens this naming it.
                        skipInstagramCheck: missingInstagram || !missingYouTube,
                        skipYouTubeCheck: missingYouTube,
                    })
                }
                onCancel={() => setConfirm(null)}
            />

            <ConfirmDialog
                open={open && confirm === "delete"}
                title="Delete application?"
                description={`The application from ${application.name} is removed from the list.`}
                confirmLabel="Delete"
                tone="danger"
                isPending={deleteMutation.isPending}
                onConfirm={() => deleteMutation.mutate(application.id)}
                onCancel={() => setConfirm(null)}
            />
        </>
    );
}
