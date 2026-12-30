import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, MapPin, MapPinPlus, X } from "lucide-react";
import { useAuthStore } from "@store/auth.store";
import { markersService } from "../services/markers.service";
import { PlaceRequestStatus } from "../components/PlaceRequestStatus";
import { MarkerDetailsTab } from "../components/marker-detail/MarkerDetailsTab";
import { MarkerLocationTab } from "../components/marker-detail/MarkerLocationTab";
import { MarkerPhotosTab } from "../components/marker-detail/MarkerPhotosTab";
import { RequestBusinessTab } from "../components/place-request/RequestBusinessTab";
import { RequestInfoTab } from "../components/place-request/RequestInfoTab";
import { ChangeHistoryPanel } from "@/components/detail/ChangeHistoryPanel";
import { NotAvailableNotice } from "@/components/detail/DetailStates";
import { useDetailTab } from "@/components/detail/useDetailTab";
import { Button, ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { Panel } from "@/components/ui/Panel";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ErrorState, LoadingState } from "@/components/ui/States";
import { Tabs } from "@/components/ui/Tabs";
import { usePageTitle } from "@/hooks/usePageTitle";
import type { Marker, MarkerApplicationDetail } from "@/types";
import type { MarkerExtras, MovedMarker } from "@/types/admin-detail";

const REVIEW_ROLES = ["admin", "super_admin", "moderator"];
const TABS = ["details", "location", "photos", "business", "request", "history"] as const;
type Tab = (typeof TABS)[number];

/** One place request, laid out like the place page: edit it and choose its business, then approve or reject. */
export function MarkerApplicationDetailPage() {
    const { appId: appIdParam } = useParams<{ appId: string }>();
    const appId = appIdParam ?? "";
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user } = useAuthStore();
    const canReview = !!user?.role?.some((r) => REVIEW_ROLES.includes(r));

    const [tab, setTab] = useDetailTab<Tab>(TABS, "details");
    const [dirty, setDirty] = useState(false);
    const [showApprove, setShowApprove] = useState(false);
    const [showReject, setShowReject] = useState(false);

    const { data: application, isLoading, error, refetch } = useQuery({
        queryKey: ["marker-application-detail", appId],
        queryFn: () => markersService.getApplication(appId),
        enabled: !!appId,
        staleTime: 5 * 60 * 1000,
    });

    usePageTitle(application?.proposed_title);

    const afterChange = () => {
        queryClient.invalidateQueries({ queryKey: ["admin-marker-applications"] });
        queryClient.invalidateQueries({ queryKey: ["marker-application-detail", appId] });
        queryClient.invalidateQueries({ queryKey: ["today", "place-requests"] });
    };

    const approveMutation = useMutation({
        mutationFn: () => markersService.approveApplication(appId),
        onSuccess: (approved) => {
            afterChange();
            queryClient.invalidateQueries({ queryKey: ["admin-markers"] });
            if (application?.business) queryClient.invalidateQueries({ queryKey: ["collabs-business", application.business.id] });
            if (approved.business_link_failed && approved.marker_id) {
                toast.error("The place is live, but it couldn't be linked to its business. Link it here.");
                navigate(`/markers/${approved.marker_id}?tab=owner`, { replace: true });
                return;
            }
            toast.success("Place request approved — the place is live");
            navigate("/markers/applications", { replace: true });
        },
        onError: (err: Error) => {
            toast.error(err.message || "Failed to approve place request");
            setShowApprove(false);
        },
    });

    const rejectMutation = useMutation({
        mutationFn: (reason: string) => markersService.rejectApplication(appId, reason),
        onSuccess: () => {
            afterChange();
            toast.success("Place request rejected");
            navigate("/markers/applications", { replace: true });
        },
        onError: (err: Error) => {
            toast.error(err.message || "Failed to reject place request");
            setShowReject(false);
        },
    });

    if (isLoading) return <LoadingState label="Loading place request…" />;

    if (error || !application) {
        return (
            <Panel>
                <ErrorState
                    title="Couldn't load this place request"
                    error={error ?? new Error("It may have been removed.")}
                    onRetry={error ? () => refetch() : undefined}
                />
                <div className="flex justify-center pb-6">
                    <ButtonLink to="/markers/applications" variant="secondary">
                        Back to place requests
                    </ButtonLink>
                </div>
            </Panel>
        );
    }

    const place = application.place as (Marker & MarkerExtras) | undefined;
    const isOpen = application.status === "pending" || application.status === "under_review";
    const canEdit = canReview && isOpen;
    const cover = (place?.media ?? application.photos)?.find(Boolean);
    const categories = application.proposed_categories ?? [];
    const businessName = application.business ? (application.business.name ?? "its business") : null;

    const store = (saved: MarkerApplicationDetail) => {
        queryClient.setQueryData(["marker-application-detail", appId], saved);
        queryClient.invalidateQueries({ queryKey: ["admin-marker-applications"] });
        queryClient.invalidateQueries({ queryKey: ["admin-audit", "place_request", appId] });
        return saved;
    };
    const saveEdits = async (changes: Record<string, unknown>) => store(await markersService.updateApplication(appId, changes));
    const createBusiness = async (payload: { name: string; owner_user_id?: string }) => {
        const saved = store(await markersService.createApplicationBusiness(appId, payload));
        queryClient.invalidateQueries({ queryKey: ["collabs-businesses"] });
        return saved;
    };
    const movePin = async (lat: number, lng: number, address?: string): Promise<MovedMarker> => {
        const saved = await saveEdits({ location: { lat, lng }, ...(address !== undefined ? { address } : {}) });
        if (!saved.place) throw new Error("The server didn't return the moved pin.");
        return saved.place as unknown as MovedMarker;
    };
    // saveEdits already put the saved request in the cache.
    const onSaved = () => {};

    return (
        <div className="space-y-5">
            <div className="flex items-start gap-4">
                {cover ? (
                    <img src={cover} alt="" className="h-14 w-14 shrink-0 rounded-card border border-line object-cover" />
                ) : (
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-card bg-brand-900 text-white">
                        <MapPinPlus className="h-6 w-6" aria-hidden />
                    </span>
                )}
                <PageHeader
                    className="min-w-0 flex-1"
                    title={application.proposed_title}
                    badge={<PlaceRequestStatus status={application.status} />}
                    description={
                        <>
                            {categories.join(", ") || "No category"}
                            {place?.region_name ? ` · ${place.region_name}` : ""}
                            {businessName ? ` · ${businessName}` : ""}
                        </>
                    }
                    actions={
                        canEdit && (
                            <Button variant="secondary" icon={X} onClick={() => setShowReject(true)}>
                                Reject
                            </Button>
                        )
                    }
                    primaryAction={
                        canEdit && (
                            <Button
                                variant="primary"
                                icon={Check}
                                onClick={() => (dirty ? toast.error("Save or discard your changes first") : setShowApprove(true))}
                            >
                                Approve
                            </Button>
                        )
                    }
                />
            </div>

            {application.status === "approved" && application.marker_id && (
                <Panel bodyClassName="flex flex-wrap items-center justify-between gap-3 p-4">
                    <p className="text-sm text-ink-muted">Approved — this request became a live place. Edit it there.</p>
                    <ButtonLink to={`/markers/${application.marker_id}`} size="sm" variant="secondary" icon={MapPin}>
                        Open place
                    </ButtonLink>
                </Panel>
            )}

            <Tabs<Tab>
                label="Place request sections"
                idPrefix="request"
                value={tab}
                onChange={setTab}
                tabs={[
                    { value: "details", label: "Details" },
                    { value: "location", label: "Location" },
                    { value: "photos", label: "Photos", count: (place?.media ?? []).filter(Boolean).length },
                    { value: "business", label: "Business" },
                    { value: "request", label: "Request" },
                    { value: "history", label: "Change history" },
                ]}
            />

            <div role="tabpanel" id={`request-panel-${tab}`} aria-labelledby={`request-tab-${tab}`}>
                {tab === "request" ? (
                    <RequestInfoTab application={application} />
                ) : tab === "history" ? (
                    <ChangeHistoryPanel entityType="place_request" entityId={appId} />
                ) : !place ? (
                    <NotAvailableNotice what="Editing a place request" />
                ) : tab === "details" ? (
                    <MarkerDetailsTab marker={place} canEdit={canEdit} onSaved={onSaved} onSave={saveEdits} onDirtyChange={setDirty} hideStatus />
                ) : tab === "location" ? (
                    <MarkerLocationTab marker={place} canEdit={canEdit} onSaved={onSaved} onMove={movePin} onDirtyChange={setDirty} />
                ) : tab === "photos" ? (
                    <MarkerPhotosTab marker={place} canEdit={canEdit} onSaved={onSaved} onSave={saveEdits} onDirtyChange={setDirty} />
                ) : (
                    <RequestBusinessTab application={application} canEdit={canEdit} onSave={saveEdits} onCreate={createBusiness} onDirtyChange={setDirty} />
                )}
            </div>

            <ConfirmDialog
                open={showApprove}
                title="Approve place request?"
                description={`“${application.proposed_title}” becomes a live place in the app${businessName ? `, linked to ${businessName}` : ""}.`}
                confirmLabel="Approve"
                onConfirm={() => approveMutation.mutate()}
                onCancel={() => setShowApprove(false)}
                isPending={approveMutation.isPending}
            />

            <ConfirmDialog
                open={showReject}
                title="Reject place request?"
                description={`The person who asked for “${application.proposed_title}” sees this reason.`}
                level="reason"
                reasonPlaceholder="e.g. This place already exists, or the location is wrong."
                reasonMinLength={3}
                reasonMaxLength={1000}
                confirmLabel="Reject"
                tone="danger"
                onConfirm={(reason) => rejectMutation.mutate(reason ?? "")}
                onCancel={() => setShowReject(false)}
                isPending={rejectMutation.isPending}
            />
        </div>
    );
}
