import { useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Play, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, SelectInput } from "@/components/ui/Field";
import { Panel } from "@/components/ui/Panel";
import { errorMessage } from "@/utils/errors";
import { pushService } from "../services/push.service";
import { PUSH_SOUND_KEY, usePushSound } from "../usePushSound";

/** The same file the app ships. */
const BRAND_SOUND_URL = "/sounds/seekkrr_notify.wav";

/** Play the SeekKrr sound in the browser. */
export function PlaySoundButton() {
    const audio = useRef<HTMLAudioElement | null>(null);
    const play = () => {
        audio.current ??= new Audio(BRAND_SOUND_URL);
        audio.current.currentTime = 0;
        audio.current.play().catch(() => toast.error("Couldn't play the sound in this browser."));
    };
    return (
        <Button icon={Play} onClick={play}>
            Play SeekKrr sound
        </Button>
    );
}

/** The sound every push plays unless a message picks its own. */
export function SoundPanel() {
    const queryClient = useQueryClient();
    const sound = usePushSound();
    const save = useMutation({
        mutationFn: (next: string) => pushService.setSound(next),
        onSuccess: (res) => {
            queryClient.setQueryData(PUSH_SOUND_KEY, res);
            toast.success("Notification sound saved");
        },
        onError: (e) => toast.error(errorMessage(e)),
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
                        options={sound.data?.options.map((o) => ({ value: o.id, label: o.label })) ?? [{ value: "", label: "Loading…" }]}
                    />
                </Field>
                <PlaySoundButton />
            </div>
        </Panel>
    );
}
