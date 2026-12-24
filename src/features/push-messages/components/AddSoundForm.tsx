import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import { errorMessage } from "@/utils/errors";
import { pushService, type PushSound } from "../services/push.service";
import { MAX_SOURCE_MB, nameFromFile, prepareSound, SOUND_ACCEPT } from "../soundFile";
import { PUSH_SOUND_KEY } from "../usePushSound";
import { PlayButton } from "./PlayButton";

/** Choose an audio file, listen to it as phones will play it, name it, and add it. */
export function AddSoundForm({ limits, added }: { limits: NonNullable<PushSound["limits"]>; added: number }) {
    const queryClient = useQueryClient();
    const fileRef = useRef<HTMLInputElement>(null);
    const [draft, setDraft] = useState<{ wav: Blob; url: string; seconds: number } | null>(null);
    const [name, setName] = useState("");
    const [error, setError] = useState("");
    const [reading, setReading] = useState(false);
    const full = added >= limits.sounds;

    const draftUrl = draft?.url;
    useEffect(() => () => void (draftUrl && URL.revokeObjectURL(draftUrl)), [draftUrl]);

    const choose = async (file: File | undefined) => {
        if (!file) return;
        setError("");
        setDraft(null);
        setReading(true);
        try {
            const { wav, seconds } = await prepareSound(file, limits.seconds);
            setDraft({ wav, seconds, url: URL.createObjectURL(wav) });
            setName(nameFromFile(file.name, limits.label));
        } catch (e) {
            setError(errorMessage(e, "Couldn't open that file."));
        } finally {
            setReading(false);
            if (fileRef.current) fileRef.current.value = "";
        }
    };

    const add = useMutation({
        mutationFn: ({ wav }: { wav: Blob }) => pushService.addSound(name.trim(), wav),
        onSuccess: (res) => {
            queryClient.setQueryData(PUSH_SOUND_KEY, res);
            setDraft(null);
            toast.success("Sound added");
        },
        onError: (e) => setError(errorMessage(e)),
    });

    return (
        <div className="space-y-3 border-t border-line pt-3">
            <h3 className="text-sm font-medium text-ink">Add your own sound</h3>
            <ul className="list-disc space-y-0.5 pl-4 text-xs text-ink-muted">
                <li>
                    Up to {limits.seconds} seconds. 1 to 3 seconds works best.
                </li>
                <li>MP3, WAV or M4A, up to {MAX_SOURCE_MB} MB.</li>
                <li>
                    Up to {limits.sounds} added sounds ({added} so far).
                </li>
                <li>Phones get a new sound the next time the app is opened. Until then they play their usual one.</li>
            </ul>
            <input ref={fileRef} type="file" accept={SOUND_ACCEPT} className="hidden" aria-label="Sound file" onChange={(e) => choose(e.target.files?.[0])} />
            {draft ? (
                <div className="space-y-3 rounded-control border border-line p-3">
                    <div className="flex items-center gap-2 text-sm text-ink-muted">
                        <PlayButton url={draft.url} name="your sound" />
                        Listen first ({draft.seconds.toFixed(1)} s)
                    </div>
                    <Field label="Name" hint={`${name.length}/${limits.label}`}>
                        <TextInput value={name} maxLength={limits.label} onChange={(e) => setName(e.target.value)} />
                    </Field>
                    <div className="flex justify-end gap-2">
                        <Button size="sm" onClick={() => setDraft(null)} disabled={add.isPending}>
                            Cancel
                        </Button>
                        <Button size="sm" variant="primary" loading={add.isPending} disabled={!name.trim()} onClick={() => add.mutate({ wav: draft.wav })}>
                            Add sound
                        </Button>
                    </div>
                </div>
            ) : (
                <Button icon={Upload} loading={reading} disabled={full} onClick={() => fileRef.current?.click()}>
                    Choose a file
                </Button>
            )}
            {full && !draft && <p className="text-xs text-ink-muted">Remove a sound to add another.</p>}
            {error && (
                <p role="alert" className="text-xs font-medium text-bad">
                    {error}
                </p>
            )}
        </div>
    );
}
