import { api } from "@/services/api";
import { API_ENDPOINTS } from "@/config/api";
import type { PushOpen } from "./push.service";

/** Something that can start an automatic push. */
export interface Trigger {
    id: string;
    group: string;
    label: string;
    /** Who gets it. */
    who: string;
    /** Words like {name} the message can use. */
    words: string[];
    /** "This collab": what the push is about, when the app can open it. */
    opens: string | null;
    /** The delay counts back from the time ("2 hours before"). */
    before: boolean;
    /** Minutes. */
    min_delay: number;
    delay: number;
}

export type ScheduleAudience = "everyone" | "creators" | "businesses";

export interface Schedule {
    /** 0 = Monday. */
    days: number[];
    /** HH:MM, India time. */
    time: string;
    audience: ScheduleAudience;
}

export interface AutomationInput {
    name: string;
    /** A trigger's id, or "schedule". */
    trigger: string;
    title: string;
    body: string;
    delay_minutes: number;
    schedule: Schedule | null;
    open: PushOpen | null;
    sound: string | null;
    daytime_only: boolean;
    once_days: number;
    enabled: boolean;
}

export interface Automation extends AutomationInput {
    id: string;
    next_run_at: string | null;
    sent_30d: number;
    last_sent_at: string | null;
}

/** A push the app already sends by itself. */
export interface Builtin {
    key: string;
    group: string;
    label: string;
    who: string;
    words: string[];
    /** Whether its wording can be changed. */
    editable: boolean;
    default_title: string | null;
    default_body: string | null;
    title: string | null;
    body: string | null;
    sound: string | null;
    enabled: boolean;
    changed: boolean;
}

export interface BuiltinInput {
    enabled: boolean;
    title: string | null;
    body: string | null;
    sound: string | null;
}

export interface AutomationList {
    automations: Automation[];
    builtins: Builtin[];
    triggers: Trigger[];
    limits: { rules: number; delay_minutes: number; once_days: number };
}

export interface AutomationSend {
    id: string;
    at: string;
    status: string;
    reason: string | null;
    title: string | null;
    /** null: sent to everyone, so not counted. */
    phones: number | null;
    people: number | null;
    names: string[];
}

export interface AutomationPreview {
    count: number;
    days: number;
    /** Some of them won't get it (a "…but hasn't" trigger). */
    at_most: boolean;
}

const E = API_ENDPOINTS.NOTIFICATIONS;

/** Automatic pushes (backend: /api/v2/notifications/automations). */
export const automationsService = {
    async list(): Promise<AutomationList> {
        const { data } = await api.get<AutomationList>(E.AUTOMATIONS);
        return { automations: data.automations ?? [], builtins: data.builtins ?? [], triggers: data.triggers ?? [], limits: data.limits };
    },
    async save(input: AutomationInput, id?: string): Promise<void> {
        if (id) await api.put(E.AUTOMATION_BY_ID(id), input);
        else await api.post(E.AUTOMATIONS, input);
    },
    async setEnabled(id: string, enabled: boolean): Promise<void> {
        await api.put(E.AUTOMATION_ENABLED(id), { enabled });
    },
    async remove(id: string): Promise<void> {
        await api.delete(E.AUTOMATION_BY_ID(id));
    },
    async test(input: AutomationInput): Promise<{ sent: number; push_enabled: boolean }> {
        const { data } = await api.post<{ sent: number; push_enabled: boolean }>(E.AUTOMATION_TEST, input);
        return data;
    },
    async preview(trigger: string, delay_minutes: number): Promise<AutomationPreview> {
        const { data } = await api.get<AutomationPreview>(E.AUTOMATION_PREVIEW, { params: { trigger, delay_minutes } });
        return data;
    },
    async history(id: string): Promise<AutomationSend[]> {
        const { data } = await api.get<{ history?: AutomationSend[] }>(E.AUTOMATION_HISTORY(id));
        return data.history ?? [];
    },
    async saveBuiltin(key: string, input: BuiltinInput): Promise<void> {
        await api.put(E.AUTOMATION_BUILTIN(key), input);
    },
};
