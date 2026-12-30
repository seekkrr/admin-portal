import { api } from "@/services/api";
import { API_ENDPOINTS } from "@/config/api";
import type {
    Marker,
    MarkerApplication,
    MarkerApplicationDetail,
    MarkersListResponse,
    MarkerApplicationsListResponse,
    ListMarkersParams,
    CreateMarkerPayload,
    UpdateMarkerPayload,
} from "@/types";

export interface ListMarkerApplicationsParams {
    status?: string;
    page?: number;
    page_size?: number;
}

export const markersService = {
    list: async (params: ListMarkersParams = {}): Promise<MarkersListResponse> => {
        const qs = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => {
            if (v !== undefined && v !== "") qs.append(k, String(v));
        });
        const { data } = await api.get(`${API_ENDPOINTS.MARKERS.BASE}?${qs}`);
        return data;
    },

    getById: async (id: string): Promise<Marker> => {
        const { data } = await api.get(API_ENDPOINTS.MARKERS.BY_ID(id));
        return data.marker;
    },

    create: async (payload: CreateMarkerPayload): Promise<Marker> => {
        const { data } = await api.post(API_ENDPOINTS.MARKERS.BASE, payload);
        return data.marker;
    },

    update: async (id: string, payload: UpdateMarkerPayload): Promise<Marker> => {
        const { data } = await api.put(API_ENDPOINTS.MARKERS.BY_ID(id), payload);
        return data.marker;
    },

    remove: async (id: string, hard = false): Promise<void> => {
        await api.delete(API_ENDPOINTS.MARKERS.BY_ID(id), { params: hard ? { hard: true } : undefined });
    },

    listApplications: async (
        params: ListMarkerApplicationsParams = {}
    ): Promise<MarkerApplicationsListResponse> => {
        const qs = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => {
            if (v !== undefined && v !== "") qs.append(k, String(v));
        });
        const { data } = await api.get(`${API_ENDPOINTS.MARKERS.APPLICATIONS}?${qs}`);
        return data;
    },

    getApplication: async (id: string): Promise<MarkerApplicationDetail> => {
        const { data } = await api.get(API_ENDPOINTS.MARKERS.APPLICATION_BY_ID(id));
        return data.application;
    },

    /** Edit a waiting request: place fields as in PUT /markers/{id}, plus business_id ("" = no business). */
    updateApplication: async (id: string, payload: Record<string, unknown>): Promise<MarkerApplicationDetail> => {
        const { data } = await api.patch(API_ENDPOINTS.MARKERS.APPLICATION_BY_ID(id), payload);
        return data.application;
    },

    /** Create a business filled in from the requested place, and assign it (admins). */
    createApplicationBusiness: async (id: string, payload: { name: string; owner_user_id?: string }): Promise<MarkerApplicationDetail> => {
        const { data } = await api.post(API_ENDPOINTS.MARKERS.APPLICATION_BUSINESS(id), payload);
        return data.application;
    },

    /** `business_link_failed`: the place went live but couldn't be linked to its business. */
    approveApplication: async (id: string): Promise<MarkerApplication & { business_link_failed: boolean }> => {
        const { data } = await api.post(API_ENDPOINTS.MARKERS.APPLICATION_APPROVE(id));
        return { ...data.application, business_link_failed: !!data.business_link_failed };
    },

    rejectApplication: async (id: string, reason?: string): Promise<MarkerApplication> => {
        const { data } = await api.post(API_ENDPOINTS.MARKERS.APPLICATION_REJECT(id), {
            rejection_reason: reason,
        });
        return data.application;
    },
};
