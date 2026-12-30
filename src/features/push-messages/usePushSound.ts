import { useQuery } from "@tanstack/react-query";
import { pushService, type PushSoundOption } from "./services/push.service";

export const PUSH_SOUND_KEY = ["push-sound"];

/** The default notification sound and the choices. */
export function usePushSound() {
    return useQuery({ queryKey: PUSH_SOUND_KEY, queryFn: () => pushService.sound(), staleTime: 5 * 60_000, retry: false });
}

/** Where to hear a sound, or null for the phone's own and silent. The SeekKrr one is the file the app ships. */
export function soundUrl(option: PushSoundOption | undefined): string | null {
    if (option?.id === "seekkrr") return "/sounds/seekkrr_notify.wav";
    return option?.url ?? null;
}
