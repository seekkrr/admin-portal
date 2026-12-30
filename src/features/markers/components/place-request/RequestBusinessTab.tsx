import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Store } from "lucide-react";
import { Panel, DetailList, DetailRow } from "@/components/ui/Panel";
import { EntityPicker } from "@/components/ui/EntityPicker";
import { Field } from "@/components/ui/Field";
import { SaveBar } from "@/components/detail/SaveBar";
import { useSyncedDraft } from "@/components/detail/useSyncedDraft";
import type { MarkerApplicationDetail } from "@/types";

/** Choose the business a requested place belongs to. It's linked when the request is approved. */
export function RequestBusinessTab({
    application,
    canEdit,
    onSave,
    onDirtyChange,
}: {
    application: MarkerApplicationDetail;
    canEdit: boolean;
    onSave: (changes: Record<string, unknown>) => Promise<unknown>;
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

    const save = useMutation({
        mutationFn: () => onSave({ business_id: businessId }),
        onSuccess: () => toast.success(businessId ? "Business assigned" : "Business removed"),
        onError: (e: Error) => toast.error(e.message),
    });

    return (
        <div className="space-y-4">
            <Panel title="Business" icon={Store} description={canEdit ? "Linked when you approve. The business's owner becomes the place's owner." : undefined}>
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
                </div>
            </Panel>
            <SaveBar dirty={dirty && canEdit} saving={save.isPending} onSave={() => save.mutate()} onDiscard={reset} />
        </div>
    );
}
