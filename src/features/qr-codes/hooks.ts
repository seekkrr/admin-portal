import { useQuery } from "@tanstack/react-query";
import { retryUnlessMissing } from "@/services/optional";
import { qrCodesService } from "./services/qr-codes.service";
import { qrPollInterval } from "./components/qrDisplay";

/**
 * QR poster queries. The numbers are counted live on the server and admins
 * want them "asap", so every query polls (10 s while the tab is visible) and
 * refetches when the window gets focus again.
 */
export const qrKeys = {
    all: ["admin-qr-codes"] as const,
    list: (search: string) => ["admin-qr-codes", "list", { search }] as const,
    detail: (id: string) => ["admin-qr-codes", "detail", id] as const,
    users: (id: string, page: number, pageSize: number) => ["admin-qr-codes", "users", id, { page, pageSize }] as const,
};

const LIVE = {
    refetchInterval: qrPollInterval,
    refetchOnWindowFocus: true,
    staleTime: 5_000,
    retry: retryUnlessMissing,
} as const;

export function useQrCodes(search: string) {
    return useQuery({
        queryKey: qrKeys.list(search),
        queryFn: () => qrCodesService.list(search),
        placeholderData: (prev) => prev,
        ...LIVE,
    });
}

export function useQrCode(id: string) {
    return useQuery({
        queryKey: qrKeys.detail(id),
        queryFn: () => qrCodesService.getById(id),
        enabled: !!id,
        ...LIVE,
    });
}

export function useQrCodeUsers(id: string, page: number, pageSize: number) {
    return useQuery({
        queryKey: qrKeys.users(id, page, pageSize),
        queryFn: () => qrCodesService.listUsers(id, page, pageSize),
        enabled: !!id,
        placeholderData: (prev) => prev,
        ...LIVE,
    });
}
