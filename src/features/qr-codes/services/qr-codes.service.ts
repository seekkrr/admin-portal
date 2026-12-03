import { api } from "@/services/api";
import { API_ENDPOINTS } from "@/config/api";
import type {
    CreateQrCodePayload,
    QrApplicationStatus,
    QrAudience,
    QrCodeAdmin,
    QrCodeUser,
    QrCodeUsersPage,
    QrPlaceType,
    QrStats,
    UpdateQrCodePayload,
} from "../types";

type Raw = Record<string, unknown>;

const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
const count = (v: unknown): number => Math.max(0, num(v) ?? 0);

const PLACE_TYPES: QrPlaceType[] = ["cafe", "stay", "business", "other"];
const AUDIENCES: QrAudience[] = ["general", "creator", "business"];
const APPLICATION_STATUSES: QrApplicationStatus[] = ["none", "pending", "approved", "rejected"];

function oneOf<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
    return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
}

/** Stats with every count present (0 when the server leaves one out). */
export function qrStatsOf(raw: unknown): QrStats {
    const r = obj(raw);
    const scans_android = count(r.scans_android);
    const scans_ios = count(r.scans_ios);
    const installed_via_qr = count(r.installed_via_qr);
    return {
        scans_total: count(r.scans_total),
        scans_android,
        scans_ios,
        scans_desktop: count(r.scans_desktop),
        already_installed: count(r.already_installed),
        installed_via_qr,
        not_installed: num(r.not_installed) ?? Math.max(0, scans_android + scans_ios - installed_via_qr),
        logins_total: count(r.logins_total),
        new_users: count(r.new_users),
        existing_users: count(r.existing_users),
        creator_applied: count(r.creator_applied),
        creator_approved: count(r.creator_approved),
        business_applied: count(r.business_applied),
        last_scan_at: str(r.last_scan_at),
    };
}

export function qrCodeOf(raw: unknown): QrCodeAdmin {
    const r = obj(raw);
    const code = str(r.code) ?? "";
    return {
        id: str(r.id) ?? str(r._id) ?? "",
        code,
        url: str(r.url) ?? (code ? `https://seekkrr.com/q/${code}` : ""),
        name: str(r.name) ?? code,
        place_type: oneOf(r.place_type, PLACE_TYPES, "other"),
        audience: oneOf(r.audience, AUDIENCES, "general"),
        notes: str(r.notes),
        business_id: str(r.business_id),
        business_name: str(r.business_name),
        active: r.active !== false,
        created_at: str(r.created_at),
        updated_at: str(r.updated_at),
        stats: qrStatsOf(r.stats),
    };
}

export function qrUserOf(raw: unknown): QrCodeUser {
    const r = obj(raw);
    return {
        user_id: str(r.user_id) ?? str(r.id) ?? "",
        name: str(r.name),
        email: str(r.email),
        joined_at: str(r.joined_at),
        attributed_at: str(r.attributed_at),
        new_user: r.new_user === true,
        method: str(r.method) ?? "",
        creator_status: oneOf(r.creator_status, APPLICATION_STATUSES, "none"),
        business_status: oneOf(r.business_status, APPLICATION_STATUSES, "none"),
    };
}

function listOf(raw: unknown): unknown[] {
    const items = obj(raw).items;
    return Array.isArray(items) ? items : [];
}

/** QR posters (backend: /api/v2/admin/qr-codes, admin roles). */
export const qrCodesService = {
    /** Newest first. `search` matches the name or code on the server. */
    list: async (search = ""): Promise<QrCodeAdmin[]> => {
        const q = search.trim();
        const { data } = await api.get<unknown>(API_ENDPOINTS.QR_CODES_ADMIN.BASE, { params: q ? { search: q } : undefined });
        return listOf(data).map(qrCodeOf);
    },

    getById: async (id: string): Promise<QrCodeAdmin> => {
        const { data } = await api.get<unknown>(API_ENDPOINTS.QR_CODES_ADMIN.BY_ID(id));
        return qrCodeOf(data);
    },

    /** The server generates the code. */
    create: async (payload: CreateQrCodePayload): Promise<QrCodeAdmin> => {
        const { data } = await api.post<unknown>(API_ENDPOINTS.QR_CODES_ADMIN.BASE, payload);
        return qrCodeOf(data);
    },

    update: async (id: string, payload: UpdateQrCodePayload): Promise<QrCodeAdmin> => {
        const { data } = await api.patch<unknown>(API_ENDPOINTS.QR_CODES_ADMIN.BY_ID(id), payload);
        return qrCodeOf(data);
    },

    /** People who logged in through this QR, newest attribution first. */
    listUsers: async (id: string, page: number, pageSize: number): Promise<QrCodeUsersPage> => {
        const { data } = await api.get<unknown>(API_ENDPOINTS.QR_CODES_ADMIN.USERS(id), { params: { page, page_size: pageSize } });
        const items = listOf(data).map(qrUserOf);
        return { items, total: count(obj(data).total) || items.length };
    },
};
