import { API_ENDPOINTS } from "@/config/api";
import { call } from "@/services/admin-detail.service";
import type { AdminYouTubeConnection } from "@/types";

/** What a sync did. `skipped` / `error` say why nothing was read. */
export interface YouTubeSyncResult {
    skipped?: "not_connected" | "no_token" | (string & {});
    error?: "needs_reconnect" | "revoked" | "rate_limited" | "quota_exceeded" | "api_error" | (string & {});
    [key: string]: unknown;
}

/**
 * A creator's YouTube connection for staff. Through `call()`, so a backend
 * without these routes yet answers with a `NotAvailableError` and the card
 * simply doesn't show.
 */
export const youtubeAdminService = {
    get: (userId: string) =>
        call<{ success?: boolean; youtube: AdminYouTubeConnection | null }>({
            method: "get",
            url: API_ENDPOINTS.ADMIN_YOUTUBE.BY_USER(encodeURIComponent(userId)),
        }),

    /** Reads the creator's numbers from YouTube now ("Sync now"). */
    sync: (userId: string) =>
        call<{ success?: boolean; result: YouTubeSyncResult | null; youtube: AdminYouTubeConnection | null }>({
            method: "post",
            url: API_ENDPOINTS.ADMIN_YOUTUBE.SYNC(encodeURIComponent(userId)),
        }),
};
