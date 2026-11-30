/**
 * QR posters: a named QR code printed on a poster in a cafe, stay or business.
 * A scan opens https://seekkrr.com/q/<code>, which sends the person to the app
 * or the right store. Backend: /api/v2/admin/qr-codes (admin roles).
 *
 * QR codes never expire. Deactivating one keeps the poster working (it still
 * sends people to the store) but its scans stop counting.
 */

export type QrPlaceType = "cafe" | "stay" | "business" | "other";

/** Creator posters open the app on the creator sign-up; business posters on the business intro. */
export type QrAudience = "general" | "creator" | "business";

/** How a login was tied to the QR. */
export type QrMethod = "app_link" | "install_referrer" | "ios_match" | "app_clip";

export type QrApplicationStatus = "none" | "pending" | "approved" | "rejected";

/** Counted live by the backend on every request (no caching). */
export interface QrStats {
    /** One per device per day. */
    scans_total: number;
    scans_android: number;
    scans_ios: number;
    scans_desktop: number;
    /** The app opened straight from the /q/ link: the person already had it. */
    already_installed: number;
    /** Fresh installs matched to this QR (Play Store referrer, iPhone match, App Clip). */
    installed_via_qr: number;
    /** max(0, phone scans − installs through this QR). */
    not_installed: number;
    logins_total: number;
    new_users: number;
    existing_users: number;
    creator_applied: number;
    creator_approved: number;
    business_applied: number;
    last_scan_at: string | null;
}

export interface QrCodeAdmin {
    id: string;
    /** 8 characters, a–z and 0–9. */
    code: string;
    /** The printed link, https://seekkrr.com/q/<code>. */
    url: string;
    name: string;
    place_type: QrPlaceType;
    audience: QrAudience;
    notes: string | null;
    business_id: string | null;
    business_name: string | null;
    active: boolean;
    created_at: string | null;
    updated_at: string | null;
    stats: QrStats;
}

export interface QrCodesListResponse {
    items: QrCodeAdmin[];
}

export interface CreateQrCodePayload {
    name: string;
    place_type: QrPlaceType;
    audience: QrAudience;
    notes?: string;
    business_id?: string;
}

export interface UpdateQrCodePayload {
    name?: string;
    place_type?: QrPlaceType;
    audience?: QrAudience;
    notes?: string;
    /** null unlinks the business. */
    business_id?: string | null;
    active?: boolean;
}

/** Someone who logged in through this QR (first touch: one QR per person, ever). */
export interface QrCodeUser {
    user_id: string;
    name: string | null;
    email: string | null;
    joined_at: string | null;
    attributed_at: string | null;
    /** Signed up around the scan (vs an account that already existed). */
    new_user: boolean;
    method: QrMethod | string;
    creator_status: QrApplicationStatus;
    business_status: QrApplicationStatus;
}

export interface QrCodeUsersPage {
    items: QrCodeUser[];
    total: number;
}
