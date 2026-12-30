import { useQuery } from "@tanstack/react-query";
import { eventsService } from "@/features/events/services/events.service";
import { automationsService } from "./services/automations.service";
import { AUTOMATIONS_KEY } from "./automations";
import { pushService } from "./services/push.service";

export const SCHEDULED_KEY = ["push-scheduled"];

export function useScheduledPushes() {
    return useQuery({ queryKey: SCHEDULED_KEY, queryFn: () => pushService.scheduled(), retry: false });
}

export function usePushEvents() {
    return useQuery({ queryKey: ["push-events"], queryFn: () => eventsService.listEvents({ per_page: 100 }), staleTime: 5 * 60_000, retry: false });
}

export function useAutomations() {
    return useQuery({ queryKey: AUTOMATIONS_KEY, queryFn: () => automationsService.list(), retry: false });
}
