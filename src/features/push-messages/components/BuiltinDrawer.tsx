import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Field, Switch } from "@/components/ui/Field";
import { Drawer } from "@/components/ui/Modal";
import { errorMessage } from "@/utils/errors";
import { AUTOMATIONS_KEY, fillIn, unknownWord } from "../automations";
import { automationsService, type Builtin } from "../services/automations.service";
import { MessageFields } from "./MessageFields";
import { PhonePreview } from "./PhonePreview";
import { SoundSelect } from "./SoundSelect";

/** Change a push the app sends by itself: on or off, its sound and, for most, its wording. */
export function BuiltinDrawer({ item, onClose }: { item: Builtin; onClose: () => void }) {
    const queryClient = useQueryClient();
    const [enabled, setEnabled] = useState(item.enabled);
    const [title, setTitle] = useState(item.title ?? "");
    const [body, setBody] = useState(item.body ?? "");
    const [sound, setSound] = useState(item.sound ?? "");

    const problem = (text: string) => {
        const bad = unknownWord(text, item.words);
        return bad === undefined ? undefined : `{${bad}} can't be used here.`;
    };
    const errors = item.editable ? { title: problem(title), body: problem(body) } : {};
    const own = title !== item.default_title || body !== item.default_body;

    const save = useMutation({
        mutationFn: () => automationsService.saveBuiltin(item.key, { enabled, title: item.editable ? title.trim() || null : null, body: item.editable ? body.trim() || null : null, sound: sound || null }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: AUTOMATIONS_KEY });
            toast.success("Saved");
            onClose();
        },
        onError: (e) => toast.error(errorMessage(e)),
    });

    return (
        <Drawer
            open
            onClose={onClose}
            title={item.label}
            subtitle={`Goes to: ${item.who.charAt(0).toLowerCase()}${item.who.slice(1)}`}
            dismissible={!save.isPending}
            footer={
                <div className="flex justify-end pb-3.5">
                    <Button variant="primary" loading={save.isPending} disabled={!!errors.title || !!errors.body} onClick={() => save.mutate()}>
                        Save
                    </Button>
                </div>
            }
        >
            <Switch checked={enabled} onChange={setEnabled} label="Turned on" description="Turned off, phones don't ring. It still shows in the activity list in the app." />
            {item.editable ? (
                <section className="space-y-4">
                    <MessageFields id="builtin" title={title} body={body} onTitle={setTitle} onBody={setBody} words={item.words} errors={errors} />
                    {own && (
                        <Button
                            size="sm"
                            onClick={() => {
                                setTitle(item.default_title ?? "");
                                setBody(item.default_body ?? "");
                            }}
                        >
                            Go back to the original wording
                        </Button>
                    )}
                    <PhonePreview title={fillIn(title || item.default_title || "")} body={fillIn(body || item.default_body || "")} opens="What it's about" />
                </section>
            ) : (
                <p className="text-sm text-ink-muted">The wording changes with each message, so it can't be edited here.</p>
            )}
            <Field label="Sound" htmlFor="builtin-sound">
                <SoundSelect id="builtin-sound" value={sound} onChange={setSound} />
            </Field>
        </Drawer>
    );
}
