import { api } from "@/services/api";
import { API_ENDPOINTS } from "@/config/api";
import type {
    AppUpdatePlatform,
    AppUpdateSettings,
    ChatSettings,
    FeatureFlag,
    PartnerPortalSettings,
    TermsDoc,
    TermsMap,
    TermsVersion,
    UpdateAppUpdatePayload,
    UpdateChatSettingsPayload,
    UpdateFeatureFlagPayload,
    UpdatePartnerPortalPayload,
} from "../types";

type PartnerPortalResponse = PartnerPortalSettings & { success?: boolean };

const toPartnerPortal = ({ sections, default_plan, updated_at }: PartnerPortalResponse): PartnerPortalSettings => ({
    sections,
    default_plan,
    updated_at: updated_at ?? null,
});

type ChatSettingsResponse = Partial<ChatSettings> & { success?: boolean };

/** A group missing from the reply counts as off (every group starts off). */
const toChatSettings = ({ audiences, ai_ready, updated_at }: ChatSettingsResponse): ChatSettings => ({
    audiences: {
        users: audiences?.users === true,
        creators: audiences?.creators === true,
        businesses: audiences?.businesses === true,
        admin: audiences?.admin === true,
    },
    ai_ready: ai_ready === true,
    updated_at: updated_at ?? null,
});

type FeatureFlagResponse = Omit<FeatureFlag, "min_app_versions"> & {
    min_app_versions?: Partial<FeatureFlag["min_app_versions"]> | null;
    /** The single number a server from before the split sends for both platforms. */
    min_app_version?: string | null;
};

export const toFeatureFlag = ({ min_app_versions, min_app_version, ...flag }: FeatureFlagResponse): FeatureFlag => {
    const versions = min_app_versions ?? { android: min_app_version, ios: min_app_version };
    return { ...flag, min_app_versions: { android: versions.android || null, ios: versions.ios || null } };
};

type AppUpdateResponse = Partial<Record<"android" | "ios", Partial<AppUpdatePlatform>>> & {
    updated_at?: string | null;
    success?: boolean;
};

const toPlatform = (p: Partial<AppUpdatePlatform> | undefined): AppUpdatePlatform => ({
    min_version: p?.min_version || null,
    store_url: p?.store_url ?? "",
});

/** A platform missing from the reply has no minimum (nobody is forced). */
export const toAppUpdate = (data: AppUpdateResponse): AppUpdateSettings => ({
    android: toPlatform(data.android),
    ios: toPlatform(data.ios),
    updated_at: data.updated_at ?? null,
});

/** Feature flags (admin|super_admin), collab terms versions, Partner Portal sections, who gets the chat
 *  and the hard-update minimum app version per platform. */
export const platformConfigService = {
    getAppUpdate: async (): Promise<AppUpdateSettings> => {
        const { data } = await api.get<AppUpdateResponse>(API_ENDPOINTS.PLATFORM_CONFIG.APP_UPDATE);
        return toAppUpdate(data);
    },

    updateAppUpdate: async (payload: UpdateAppUpdatePayload): Promise<AppUpdateSettings> => {
        const { data } = await api.put<AppUpdateResponse>(API_ENDPOINTS.PLATFORM_CONFIG.APP_UPDATE, payload);
        return toAppUpdate(data);
    },

    getPartnerPortal: async (): Promise<PartnerPortalSettings> => {
        const { data } = await api.get<PartnerPortalResponse>(API_ENDPOINTS.PLATFORM_CONFIG.PARTNER_PORTAL);
        return toPartnerPortal(data);
    },

    updatePartnerPortal: async (payload: UpdatePartnerPortalPayload): Promise<PartnerPortalSettings> => {
        const { data } = await api.put<PartnerPortalResponse>(API_ENDPOINTS.PLATFORM_CONFIG.PARTNER_PORTAL, payload);
        return toPartnerPortal(data);
    },

    getChatSettings: async (): Promise<ChatSettings> => {
        const { data } = await api.get<ChatSettingsResponse>(API_ENDPOINTS.PLATFORM_CONFIG.CHAT);
        return toChatSettings(data);
    },

    updateChatSettings: async (payload: UpdateChatSettingsPayload): Promise<ChatSettings> => {
        const { data } = await api.put<ChatSettingsResponse>(API_ENDPOINTS.PLATFORM_CONFIG.CHAT, payload);
        return toChatSettings(data);
    },

    listFlags: async (): Promise<FeatureFlag[]> => {
        const { data } = await api.get<{ flags: FeatureFlagResponse[] }>(API_ENDPOINTS.PLATFORM_CONFIG.FEATURES_ADMIN);
        return (data.flags ?? []).map(toFeatureFlag);
    },

    updateFlag: async (key: string, payload: UpdateFeatureFlagPayload): Promise<FeatureFlag> => {
        const { data } = await api.put<{ flag: FeatureFlagResponse }>(API_ENDPOINTS.PLATFORM_CONFIG.FEATURE_BY_KEY(key), payload);
        return toFeatureFlag(data.flag);
    },

    getTerms: async (): Promise<TermsMap> => {
        const { data } = await api.get<{ terms: TermsMap }>(API_ENDPOINTS.PLATFORM_CONFIG.TERMS);
        return data.terms ?? {};
    },

    /** Publishing a new version forces users to re-accept before their next collab action. */
    publishTerms: async (doc: TermsDoc, version: string, url?: string): Promise<TermsVersion> => {
        const { data } = await api.put<{ terms: TermsVersion }>(API_ENDPOINTS.PLATFORM_CONFIG.TERMS_BY_DOC(doc), {
            version,
            url: url || null,
        });
        return data.terms;
    },
};
