import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { QrCode } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/Field";
import { EntityPicker } from "@/components/ui/EntityPicker";
import { qrCodesService } from "../services/qr-codes.service";
import { qrKeys } from "../hooks";
import { AUDIENCE_OPTIONS, audienceFormHint, PLACE_TYPE_OPTIONS } from "./qrDisplay";
import type { CreateQrCodePayload, QrAudience, QrCodeAdmin, QrPlaceType, UpdateQrCodePayload } from "../types";

const FORM_ID = "qr-code-form";
const NAME_MAX = 120;
const NOTES_MAX = 500;

interface QrCodeFormModalProps {
    open: boolean;
    /** null = a new QR. Pass a snapshot, so the 10 s refresh doesn't reset the form while editing. */
    qr: QrCodeAdmin | null;
    onClose: () => void;
    onCreated?: (qr: QrCodeAdmin) => void;
}

/** Create a QR poster, or edit its name, place type, audience, notes and linked business. */
export function QrCodeFormModal({ open, qr, onClose, onCreated }: QrCodeFormModalProps) {
    const queryClient = useQueryClient();
    const editing = qr !== null;

    const [name, setName] = useState("");
    const [placeType, setPlaceType] = useState<QrPlaceType>("cafe");
    const [audience, setAudience] = useState<QrAudience>("general");
    const [notes, setNotes] = useState("");
    const [businessId, setBusinessId] = useState("");

    // A fresh form every time it opens.
    useEffect(() => {
        if (!open) return;
        setName(qr?.name ?? "");
        setPlaceType(qr?.place_type ?? "cafe");
        setAudience(qr?.audience ?? "general");
        setNotes(qr?.notes ?? "");
        setBusinessId(qr?.business_id ?? "");
    }, [open, qr]);

    const createMutation = useMutation({
        mutationFn: (payload: CreateQrCodePayload) => qrCodesService.create(payload),
        onSuccess: (created) => {
            queryClient.invalidateQueries({ queryKey: qrKeys.all });
            toast.success("QR created");
            onClose();
            onCreated?.(created);
        },
        onError: (e: Error) => toast.error(e.message || "Couldn't create the QR"),
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, payload }: { id: string; payload: UpdateQrCodePayload }) => qrCodesService.update(id, payload),
        onSuccess: (updated) => {
            queryClient.setQueryData(qrKeys.detail(updated.id), updated);
            queryClient.invalidateQueries({ queryKey: qrKeys.all });
            toast.success("QR updated");
            onClose();
        },
        onError: (e: Error) => toast.error(e.message || "Couldn't save the QR"),
    });

    const isPending = createMutation.isPending || updateMutation.isPending;

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        const trimmedName = name.trim();
        const trimmedNotes = notes.trim();
        if (!trimmedName) {
            toast.error("Name is required");
            return;
        }

        if (!qr) {
            const payload: CreateQrCodePayload = { name: trimmedName, place_type: placeType, audience };
            if (trimmedNotes) payload.notes = trimmedNotes;
            if (businessId) payload.business_id = businessId;
            createMutation.mutate(payload);
            return;
        }

        // Only what changed.
        const payload: UpdateQrCodePayload = {};
        if (trimmedName !== qr.name) payload.name = trimmedName;
        if (placeType !== qr.place_type) payload.place_type = placeType;
        if (audience !== qr.audience) payload.audience = audience;
        if (trimmedNotes !== (qr.notes ?? "")) payload.notes = trimmedNotes;
        if (businessId !== (qr.business_id ?? "")) payload.business_id = businessId || null;
        if (Object.keys(payload).length === 0) {
            onClose();
            return;
        }
        updateMutation.mutate({ id: qr.id, payload });
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            dismissible={!isPending}
            icon={QrCode}
            title={editing ? "Edit QR" : "New QR"}
            description={editing ? undefined : "A code for one poster. Name it after where the poster goes."}
            size="lg"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button type="submit" form={FORM_ID} variant="primary" loading={isPending}>
                        {editing ? "Save changes" : "Create QR"}
                    </Button>
                </>
            }
        >
            <form id={FORM_ID} onSubmit={handleSubmit} className="space-y-4">
                <Field label="Name" required hint="Admins see this name; it isn't printed.">
                    <TextInput
                        required
                        maxLength={NAME_MAX}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Cafe de Bir, counter poster"
                        autoComplete="off"
                    />
                </Field>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Place type" required>
                        <SelectInput value={placeType} onChange={(e) => setPlaceType(e.target.value as QrPlaceType)} options={PLACE_TYPE_OPTIONS} />
                    </Field>
                    <Field label="Audience" required hint={audienceFormHint(audience)}>
                        <SelectInput value={audience} onChange={(e) => setAudience(e.target.value as QrAudience)} options={AUDIENCE_OPTIONS} />
                    </Field>
                </div>

                <Field label="Linked business" htmlFor="qr-business" hint="Optional — the business whose place has the poster.">
                    <EntityPicker id="qr-business" type="business" label="Linked business" value={businessId} onChange={(id) => setBusinessId(id)} />
                </Field>

                <Field label="Notes" hint={`Optional — where exactly it's stuck, who to ask. ${notes.length}/${NOTES_MAX}`}>
                    <TextArea rows={3} maxLength={NOTES_MAX} value={notes} onChange={(e) => setNotes(e.target.value)} />
                </Field>
            </form>
        </Modal>
    );
}
