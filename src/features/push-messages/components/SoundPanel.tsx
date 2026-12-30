import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2, Volume2 } from "lucide-react";
import { IconButton } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Field, SelectInput } from "@/components/ui/Field";
import { Panel } from "@/components/ui/Panel";
import { errorMessage } from "@/utils/errors";
import { pushService, type PushSoundOption } from "../services/push.service";
import { PUSH_SOUND_KEY, soundUrl, usePushSound } from "../usePushSound";
import { AddSoundForm } from "./AddSoundForm";
import { PlayButton } from "./PlayButton";

/** The sound every push plays unless a message picks its own; add, hear and remove sounds. */
export function SoundPanel() {
    const queryClient = useQueryClient();
    const sound = usePushSound();
    const [removing, setRemoving] = useState<PushSoundOption | null>(null);
    const options = sound.data?.options ?? [];
    const playable = options.flatMap((o) => {
        const url = soundUrl(o);
        return url ? [{ o, url }] : [];
    });

    const save = useMutation({
        mutationFn: (next: string) => pushService.setSound(next),
        onSuccess: (res) => {
            queryClient.setQueryData(PUSH_SOUND_KEY, res);
            toast.success("Notification sound saved");
        },
        onError: (e) => toast.error(errorMessage(e)),
    });
    const remove = useMutation({
        mutationFn: (id: string) => pushService.removeSound(id),
        onSuccess: (res) => {
            queryClient.setQueryData(PUSH_SOUND_KEY, res);
            setRemoving(null);
            toast.success("Sound removed");
        },
        onError: (e) => {
            setRemoving(null);
            toast.error(errorMessage(e));
        },
    });

    return (
        <Panel title="Notification sound" icon={Volume2}>
            <div className="space-y-3">
                <Field
                    label="Sound for every push"
                    error={sound.isError ? "Couldn't load the sound setting." : undefined}
                    hint="Also used for automatic pushes, like collab messages and bookings. Phones on an older app version play their usual sound."
                >
                    <SelectInput
                        value={(save.isPending ? save.variables : sound.data?.sound) ?? ""}
                        disabled={!sound.data || save.isPending}
                        onChange={(e) => save.mutate(e.target.value)}
                        options={sound.data ? options.map((o) => ({ value: o.id, label: o.label })) : [{ value: "", label: "Loading…" }]}
                    />
                </Field>

                {playable.length > 0 && (
                    <ul className="space-y-1" aria-label="Sounds to listen to">
                        {playable.map(({ o, url }) => (
                            <li key={o.id} className="flex items-center gap-2 text-sm">
                                <PlayButton url={url} name={o.label} />
                                <span className="min-w-0 flex-1 truncate text-ink" title={o.label}>
                                    {o.label}
                                    {o.seconds ? <span className="text-ink-faint"> · {o.seconds} s</span> : null}
                                </span>
                                {o.custom && (
                                    <IconButton
                                        icon={Trash2}
                                        size="sm"
                                        label={o.id === sound.data?.sound ? `${o.label} is the sound for every push; choose another to remove it` : `Remove ${o.label}`}
                                        disabled={o.id === sound.data?.sound}
                                        className="hover:bg-bad-soft hover:text-bad"
                                        onClick={() => setRemoving(o)}
                                    />
                                )}
                            </li>
                        ))}
                    </ul>
                )}

                {sound.data?.limits && <AddSoundForm limits={sound.data.limits} added={options.filter((o) => o.custom).length} />}
            </div>

            <ConfirmDialog
                open={!!removing}
                title="Remove this sound?"
                description={removing ? `"${removing.label}" is removed from phones when the app is next opened. Scheduled pushes that use it play the sound for every push instead.` : undefined}
                confirmLabel="Remove sound"
                tone="danger"
                isPending={remove.isPending}
                onConfirm={() => removing && remove.mutate(removing.id)}
                onCancel={() => setRemoving(null)}
            />
        </Panel>
    );
}
