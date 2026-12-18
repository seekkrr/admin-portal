import { api } from "@/services/api";
import { API_ENDPOINTS } from "@/config/api";
import { call } from "@/services/admin-detail.service";
import type { CollabCreatorProfile, CreatorApplication, InstagramApplicationCheck, YouTubeApplicationCheck } from "@/types";

/** The approve call's error code when the applicant lists Instagram but hasn't connected it. */
export const INSTAGRAM_NOT_CONNECTED = "INSTAGRAM_NOT_CONNECTED";

/** The approve call's error code when the applicant lists YouTube but hasn't connected it. */
export const YOUTUBE_NOT_CONNECTED = "YOUTUBE_NOT_CONNECTED";

export interface CreatorApplicationsListResponse {
    applications: CreatorApplication[];
    pagination: {
        total: number;
        page: number;
        page_size: number;
        total_pages: number;
    };
    pending_count: number;
}

export interface CreatorApplicationDetail {
    application: CreatorApplication;
    /** Null for a website application (no account behind it) and on a backend that predates this field. */
    creator_profile: CollabCreatorProfile | null;
    /** Null on a backend that predates Instagram connect. */
    instagram_check: InstagramApplicationCheck | null;
    /** Null on a backend that predates YouTube connect. */
    youtube_check: YouTubeApplicationCheck | null;
}

export interface ListCreatorApplicationsParams {
    status?: "pending" | "verifying" | "approved" | "rejected";
    search?: string;
    page?: number;
    page_size?: number;
}

export const creatorApplicationsService = {
    /** List all creator applications with optional filters */
    listApplications: async (
        params: ListCreatorApplicationsParams = {}
    ): Promise<CreatorApplicationsListResponse> => {
        const searchParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== "") {
                searchParams.append(key, String(value));
            }
        });
        const raw = (await api.get<Record<string, unknown>>(
            `${API_ENDPOINTS.CREATOR_APPLICATIONS.LIST}?${searchParams.toString()}`
        )).data as {
            applications?: CreatorApplication[];
            total?: number;
            page?: number;
            page_size?: number;
            total_pages?: number;
            pending_count?: number;
        };
        return {
            applications: raw.applications ?? [],
            pagination: {
                total: raw.total ?? 0,
                page: raw.page ?? 1,
                page_size: raw.page_size ?? 20,
                total_pages: raw.total_pages ?? 1,
            },
            pending_count: raw.pending_count ?? 0,
        };
    },

    /** Fetch a single creator application, with the applicant's creator profile when there is one */
    getApplication: async (id: string): Promise<CreatorApplicationDetail> => {
        const response = await api.get<{
            success: boolean;
            application: CreatorApplication;
            creator_profile?: CollabCreatorProfile | null;
            instagram_check?: InstagramApplicationCheck | null;
            youtube_check?: YouTubeApplicationCheck | null;
        }>(API_ENDPOINTS.CREATOR_APPLICATIONS.BY_ID(id));
        return {
            application: response.data.application,
            creator_profile: response.data.creator_profile ?? null,
            instagram_check: response.data.instagram_check ?? null,
            youtube_check: response.data.youtube_check ?? null,
        };
    },

    /**
     * Approve a creator application. Goes through `call()` so a refusal keeps
     * its error code: 409 `INSTAGRAM_NOT_CONNECTED` when the applicant lists
     * Instagram without connecting it (while connecting is required), and
     * `YOUTUBE_NOT_CONNECTED` the same for YouTube. `skipInstagramCheck` /
     * `skipYouTubeCheck` approve anyway.
     */
    approveApplication: (
        id: string,
        { skipInstagramCheck = false, skipYouTubeCheck = false }: { skipInstagramCheck?: boolean; skipYouTubeCheck?: boolean } = {}
    ): Promise<{ success: boolean; application: CreatorApplication }> => {
        const params = new URLSearchParams();
        if (skipInstagramCheck) params.set("skip_instagram_check", "true");
        if (skipYouTubeCheck) params.set("skip_youtube_check", "true");
        const query = params.toString();
        return call<{ success: boolean; application: CreatorApplication }>({
            method: "post",
            url: `${API_ENDPOINTS.CREATOR_APPLICATIONS.APPROVE(id)}${query ? `?${query}` : ""}`,
        });
    },

    /** Reject a creator application */
    rejectApplication: async (
        id: string,
        reason?: string
    ): Promise<{ success: boolean; application: CreatorApplication }> => {
        const response = await api.post<{ success: boolean; application: CreatorApplication }>(
            API_ENDPOINTS.CREATOR_APPLICATIONS.REJECT(id),
            { reason }
        );
        return response.data;
    },

    /** Delete a creator application (hard=true for permanent, super_admin only) */
    deleteApplication: async (
        id: string,
        hard: boolean = false
    ): Promise<{ success: boolean; deleted: boolean }> => {
        const response = await api.delete<{ success: boolean; deleted: boolean }>(
            `${API_ENDPOINTS.CREATOR_APPLICATIONS.DELETE(id)}?hard=${hard}`
        );
        return response.data;
    },
};
