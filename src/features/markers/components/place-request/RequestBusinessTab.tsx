import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Store } from "lucide-react";
import { Panel, DetailList, DetailRow } from "@/components/ui/Panel";
import { EntityPicker } from "@/components/ui/EntityPicker";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { SaveBar } from "@/components/detail/SaveBar";
import { useAdminAccess } from "@/components/detail/useAdminAccess";
import { useSyncedDraft } from "@/components/detail/useSyncedDraft";
import type { MarkerApplicationDetail } from "@/types";
import { CreateBusinessPanel, type NewBusiness } from "../CreateBusinessPanel";

/** Choose the business a requested place belongs to. It's linked when the request is approved. */
export function RequestBusinessTab({
    application,
    canEdit,
    onSave,
    onCreate,
    onDirtyChange,
}: {
    application: MarkerApplicationDetail;
    canEdit: boolean;
    onSave: (changes: Record<string, unknown>) => Promise<unknown>;
    onCreate: (payload: NewBusiness) => Promise<unknown>;
    onDirtyChange: (dirty: boolean) => void;
}) {
    const { business, requested_by_business: requester } = application;
    const base = business?.id ?? "";
    const [businessId, setBusinessId, reset] = useSyncedDraft<string>(base);
    const dirty = businessId !== base;
    useEffect(() => {
        onDirtyChange(dirty);
        return () => onDirtyChange(false);
    }, [dirty, onDirtyChange]);

    const queryClient = useQueryClient();
    const refreshBusiness = (id: string) => {
        if (id) queryClient.invalidateQueries({ queryKey: ["collabs-business", id] });
    };
    const save = useMutation({
        mutationFn: () => onSave({ business_id: businessId }),
        onSuccess: () => {
            toast.success(businessId ? "Business assigned and its empty details filled in" : "Business removed");
            refreshBusiness(businessId);
        },
        onError: (e: Error) => toast.error(e.message),
    });
    // Assigning the same business again copies whatever it still has empty.
    const copy = useMutation({
        mutationFn: () => onSave({ business_id: base }),
        onSuccess: () => {
            toast.success("Empty business details filled in from the place");
            refreshBusiness(base);
        },
        onError: (e: Error) => toast.error(e.message),
    });

    // Creating a business needs an admin, like on the Businesses page.
    const { isAdmin } = useAdminAccess();

    return (
        <div className="space-y-4">
            <Panel
                title="Business"
                icon={Store}
                description={
                    canEdit
                        ? "Assigning fills in whatever the business left empty from the place: description, category, region, photos, website and contact. The place is linked when you approve."
                        : undefined
                }
            >
                <div className="space-y-4">
                    <DetailList>
                        <DetailRow
                            label="Business"
                            value={
                                business ? (
                                    <Link to={`/collabs/businesses/${business.id}`} className="font-medium text-accent-700 hover:underline">
                                        {business.name ?? business.id}
                                    </Link>
                                ) : (
                                    "None"
                                )
                            }
                        />
                        {requester && (
                            <DetailRow
                                label="Requested by"
                                value={
                                    <Link to={`/collabs/businesses/${requester.id}`} className="text-accent-700 hover:underline">
                                        {requester.name ?? requester.id}
                                    </Link>
                                }
                            />
                        )}
                    </DetailList>
                    {canEdit && (
                        <Field
                            label="Assign a business"
                            htmlFor="request-business"
                            hint={
                                requester && businessId !== requester.id
                                    ? `${requester.name ?? "The business that asked"} will see that the place wasn't linked to it.`
                                    : "Search by name, or paste a business ID. Leave empty for none."
                            }
                        >
                            <EntityPicker id="request-business" type="business" label="Business" value={businessId} onChange={(id) => setBusinessId(id)} />
                        </Field>
                    )}
                    {canEdit && business && !dirty && (
                        <div className="flex flex-wrap items-center gap-3">
                            <Button variant="secondary" icon={Copy} loading={copy.isPending} onClick={() => copy.mutate()}>
                                Copy place details to business
                            </Button>
                            <span className="text-xs text-ink-faint">Only fills in what's empty. Use it after editing the place.</span>
                        </div>
                    )}
                </div>
            </Panel>
            {canEdit && isAdmin && !business && !businessId && (
                <CreateBusinessPanel placeName={application.proposed_title} submitLabel="Create and assign" onCreate={onCreate} />
            )}
            <SaveBar dirty={dirty && canEdit} saving={save.isPending} onSave={() => save.mutate()} onDiscard={reset} />
        </div>
    );
}
