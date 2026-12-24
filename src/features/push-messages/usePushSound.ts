import { useQuery } from "@tanstack/react-query";
import { pushService } from "./services/push.service";

export const PUSH_SOUND_KEY = ["push-sound"];

/** The default notification sound and the choices. */
export function usePushSound() {
    return useQuery({ queryKey: PUSH_SOUND_KEY, queryFn: () => pushService.sound(), staleTime: 5 * 60_000, retry: false });
}
