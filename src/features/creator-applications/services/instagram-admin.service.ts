import { API_ENDPOINTS } from "@/config/api";
import { call } from "@/services/admin-detail.service";
import type { AdminInstagramConnection } from "@/types";

/** What a sync did. `skipped` / `error` say why nothing was read. */
export interface InstagramSyncResult {
    skipped?: "not_connected" | "no_token" | (string & {});
    error?: "needs_reconnect" | "rate_limited" | "graph_error" | (string & {});
    [key: string]: unknown;
}

/**
 * A creator's Instagram connection for staff. Through `call()`, so a backend
 * without these routes yet answers with a `NotAvailableError` and the card
 * simply doesn't show.
 */
export const instagramAdminService = {
    get: (userId: string) =>
        call<{ success?: boolean; instagram: AdminInstagramConnection | null }>({
            method: "get",
            url: API_ENDPOINTS.ADMIN_INSTAGRAM.BY_USER(encodeURIComponent(userId)),
        }),

    /** Reads the creator's numbers from Instagram now ("Sync now"). */
    sync: (userId: string) =>
        call<{ success?: boolean; result: InstagramSyncResult | null; instagram: AdminInstagramConnection | null }>({
            method: "post",
            url: API_ENDPOINTS.ADMIN_INSTAGRAM.SYNC(encodeURIComponent(userId)),
        }),
};
