import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { EntityPicker } from "@/components/ui/EntityPicker";
import { Field, TextInput } from "@/components/ui/Field";

export interface NewBusiness {
    name: string;
    owner_user_id?: string;
}

/** Create a business filled in from a place (or a place request); the server copies the details. */
export function CreateBusinessPanel({ placeName, submitLabel, onCreate }: { placeName: string; submitLabel: string; onCreate: (payload: NewBusiness) => Promise<unknown> }) {
    const [name, setName] = useState(placeName.slice(0, 150));
    const [ownerId, setOwnerId] = useState("");
    const create = useMutation({
        mutationFn: () => onCreate({ name: name.trim(), ...(ownerId ? { owner_user_id: ownerId } : {}) }),
        onSuccess: () => toast.success("Business created with this place's details"),
        onError: (e: Error) => toast.error(e.message),
    });
    return (
        <Panel title="Or create the business from this place" icon={Plus} description="Its details are copied from the place as saved now, so finish editing the place first.">
            <form
                className="space-y-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    if (name.trim()) create.mutate();
                }}
            >
                <Field label="Business name" required>
                    <TextInput value={name} onChange={(e) => setName(e.target.value)} maxLength={150} />
                </Field>
                <Field label="Owner" htmlFor="new-business-owner" hint="Optional. The business goes live once it has an owner.">
                    <EntityPicker id="new-business-owner" type="user" label="Owner" value={ownerId} onChange={(id) => setOwnerId(id)} />
                </Field>
                <Button type="submit" variant="primary" icon={Plus} disabled={!name.trim()} loading={create.isPending}>
                    {submitLabel}
                </Button>
            </form>
        </Panel>
    );
}
