import { api } from "@/services/api";
import { API_ENDPOINTS } from "@/config/api";

/**
 * "all" (everyone), "region:<id>", "event:<id>" (people who RSVP'd), "business:<id>" (its owner and
 * team), or "users" / "creators" / "businesses" with the chosen ones in `recipients`.
 */
export type GroupKey = string;

export type RecipientAudience = "users" | "creators" | "businesses";

export interface PushRecipient {
    id: string;
    name: string;
    /** Email, or a business's status and region. */
    detail?: string | null;
}

export interface UnmatchedRecipient {
    /** What was typed. */
    input: string;
    reason: string;
    /** Close matches to choose from. */
    candidates: PushRecipient[];
}

export interface RecipientCheck {
    matched: PushRecipient[];
    unmatched: UnmatchedRecipient[];
}

export interface PushSound {
    /** The default for every push. */
    sound: string;
    options: { id: string; label: string }[];
}

export interface BroadcastInput {
    title: string;
    body: string;
    group_key: GroupKey;
    /** Ids, for "users", "creators" and "businesses". */
    recipients?: string[];
    /** Omit for the default sound. */
    sound?: string;
    image?: string;
    long_body?: string;
    /** ISO time (UTC); omit to send now. */
    send_at?: string;
}

export interface BroadcastResult {
    group: string;
    scheduled?: boolean;
    id?: string;
    send_at?: string;
    published?: boolean;
    push_enabled?: boolean;
    /** Chosen recipients or one business: phones the push went to, and accounts. */
    sent?: number;
    people?: number;
    [key: string]: unknown;
}

export interface ScheduledPush {
    id: string;
    group_key: string;
    title: string;
    body: string;
    image: string | null;
    long_body: string | null;
    sound?: string | null;
    recipients?: PushRecipient[];
    send_at: string | null;
    status: string;
    created_at: string | null;
    sent_at: string | null;
}

/** Admin push broadcast + scheduled pushes (backend: /api/v2/notifications). */
export const pushService = {
    async broadcast(input: BroadcastInput): Promise<BroadcastResult> {
        const { data } = await api.post<BroadcastResult>(API_ENDPOINTS.NOTIFICATIONS.BROADCAST, input);
        return data;
    },
    async resolveRecipients(audience: RecipientAudience, recipients: string[]): Promise<RecipientCheck> {
        const { data } = await api.post<Partial<RecipientCheck>>(API_ENDPOINTS.NOTIFICATIONS.RESOLVE_RECIPIENTS, { audience, recipients });
        return { matched: data.matched ?? [], unmatched: data.unmatched ?? [] };
    },
    async sound(): Promise<PushSound> {
        const { data } = await api.get<PushSound>(API_ENDPOINTS.NOTIFICATIONS.SOUND);
        return { sound: data.sound, options: data.options ?? [] };
    },
    async setSound(sound: string): Promise<PushSound> {
        const { data } = await api.put<PushSound>(API_ENDPOINTS.NOTIFICATIONS.SOUND, { sound });
        return { sound: data.sound, options: data.options ?? [] };
    },
    async scheduled(): Promise<ScheduledPush[]> {
        const { data } = await api.get<{ scheduled?: ScheduledPush[] }>(API_ENDPOINTS.NOTIFICATIONS.SCHEDULED);
        return data.scheduled ?? [];
    },
    async cancel(id: string): Promise<boolean> {
        const { data } = await api.delete<{ cancelled?: boolean }>(API_ENDPOINTS.NOTIFICATIONS.SCHEDULED_BY_ID(id));
        return !!data.cancelled;
    },
};
