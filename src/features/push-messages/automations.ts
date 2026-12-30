import { NO_CHOICE, openInput, openProblem, RECORD, type OpenChoice } from "./openTargets";
import type { Automation, AutomationInput, Schedule, ScheduleAudience, Trigger } from "./services/automations.service";

export const AUTOMATIONS_KEY = ["push-automations"];

/** Not something that happened: chosen days every week. */
export const SCHEDULE = "schedule";
export const TITLE_MAX = 120;
export const BODY_MAX = 500;

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const AUDIENCES: Record<ScheduleAudience, string> = { everyone: "Everyone", creators: "All creators", businesses: "All businesses" };

/** What each word shows in the preview (the server's test uses the same people). */
export const SAMPLE: Record<string, string> = {
    name: "Asha",
    place: "Cafe Appas",
    business: "Cafe Appas",
    creator: "Neha Rao",
    offer: "Lunch for two",
    want: "1 reel",
    experience: "Sunrise trek",
    when: "Sat 3 Jan, 7:00 AM",
    dates: "3 Jan – 5 Jan",
    reason: "We're closed that day",
    days: "7",
    message: "You've used 8 of 10 collabs this month.",
};

const WORD = /\{\s*([a-zA-Z_]*)\s*\}/g;

export const fillIn = (text: string) => text.replace(WORD, (_, w: string) => SAMPLE[w] ?? `{${w}}`);

/** The first {word} this message can't use. */
export function unknownWord(text: string, words: string[]): string | undefined {
    return [...text.matchAll(WORD)].map((m) => m[1] ?? "").find((w) => !words.includes(w));
}

export type Unit = "minutes" | "hours" | "days";
const UNIT: Record<Unit, number> = { minutes: 1, hours: 60, days: 1440 };

export function splitDelay(minutes: number): { amount: number; unit: Unit } {
    if (minutes && minutes % 1440 === 0) return { amount: minutes / 1440, unit: "days" };
    if (minutes && minutes % 60 === 0) return { amount: minutes / 60, unit: "hours" };
    return { amount: minutes, unit: minutes ? "minutes" : "hours" };
}

export const joinDelay = (amount: number, unit: Unit) => Math.round(amount * UNIT[unit]);

export function delayText(minutes: number): string {
    const { amount, unit } = splitDelay(minutes);
    return `${amount} ${amount === 1 ? unit.slice(0, -1) : unit}`;
}

/** "14:30" → "2:30 PM". */
export function timeText(time: string): string {
    const [h = 0, m = 0] = time.split(":").map(Number);
    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export function daysText(days: number[]): string {
    const key = [...days].sort((a, b) => a - b).join("");
    if (key === "0123456") return "Every day";
    if (key === "01234") return "Weekdays";
    if (key === "56") return "Weekends";
    return [...days].sort((a, b) => a - b).map((d) => DAYS[d]).join(", ");
}

/** "2 hours after a collab is approved", "Mon, Thu at 6:00 PM". */
export function whenText(a: Pick<AutomationInput, "trigger" | "delay_minutes" | "schedule">, triggers: Trigger[]): string {
    if (a.schedule) return `${daysText(a.schedule.days)} at ${timeText(a.schedule.time)}`;
    const t = triggers.find((x) => x.id === a.trigger);
    if (!t) return a.trigger;
    if (!a.delay_minutes) return `${t.label}: right away`;
    return `${t.label}: ${delayText(a.delay_minutes)} ${t.before ? "before" : "after"}`;
}

export function whoText(a: Pick<AutomationInput, "trigger" | "schedule">, triggers: Trigger[]): string {
    if (a.schedule) return AUDIENCES[a.schedule.audience];
    return triggers.find((x) => x.id === a.trigger)?.who ?? "";
}

/** The form's fields. */
export interface Draft {
    name: string;
    trigger: string;
    title: string;
    body: string;
    amount: string;
    unit: Unit;
    schedule: Schedule;
    open: OpenChoice;
    sound: string;
    daytime: boolean;
    once: string;
    enabled: boolean;
}

export const EMPTY: Draft = {
    name: "",
    trigger: "",
    title: "",
    body: "",
    amount: "0",
    unit: "hours",
    schedule: { days: [], time: "18:00", audience: "everyone" },
    open: NO_CHOICE,
    sound: "",
    daytime: true,
    once: "0",
    enabled: true,
};

export function draftOf(a: Automation): Draft {
    const { amount, unit } = splitDelay(a.delay_minutes);
    return {
        name: a.name,
        trigger: a.trigger,
        title: a.title,
        body: a.body,
        amount: String(amount),
        unit,
        schedule: a.schedule ?? EMPTY.schedule,
        open: a.open ? { screen: a.open.screen, id: a.open.id ?? "", name: a.open.name ?? "", url: a.open.url ?? "" } : NO_CHOICE,
        sound: a.sound ?? "",
        daytime: a.schedule ? true : a.daytime_only,
        once: String(a.once_days),
        enabled: a.enabled,
    };
}

/** The draft after another trigger is picked: its usual delay, and nothing it can't open. */
export function withTrigger(d: Draft, id: string, triggers: Trigger[]): Draft {
    const t = triggers.find((x) => x.id === id);
    const { amount, unit } = splitDelay(t?.delay ?? 0);
    const open = t?.opens ? { ...NO_CHOICE, screen: RECORD, name: t.opens } : d.open.screen === RECORD ? NO_CHOICE : d.open;
    return { ...d, trigger: id, amount: String(amount), unit, open };
}

export function inputOf(d: Draft): AutomationInput {
    const weekly = d.trigger === SCHEDULE;
    return {
        name: d.name.trim(),
        trigger: d.trigger,
        title: d.title.trim(),
        body: d.body.trim(),
        delay_minutes: weekly ? 0 : joinDelay(Number(d.amount) || 0, d.unit),
        schedule: weekly ? d.schedule : null,
        open: openInput(d.open.screen, d.open.id, d.open.url) ?? null,
        sound: d.sound || null,
        daytime_only: d.daytime,
        once_days: weekly ? 0 : Number(d.once) || 0,
        enabled: d.enabled,
    };
}

export type DraftProblems = Partial<Record<"name" | "trigger" | "title" | "body" | "delay" | "days" | "time" | "open", string>>;

export function problemsOf(d: Draft, triggers: Trigger[], maxDelay: number): DraftProblems {
    const t = triggers.find((x) => x.id === d.trigger);
    const weekly = d.trigger === SCHEDULE;
    const words = t?.words ?? [];
    const out: DraftProblems = {};
    const message = (text: string, empty: string) => {
        if (!text.trim()) return empty;
        const bad = unknownWord(text, words);
        return bad === undefined ? undefined : `{${bad}} can't be used here.`;
    };
    if (!d.name.trim()) out.name = "Give it a name.";
    if (!t && !weekly) out.trigger = "Choose what starts it.";
    out.title = message(d.title, "Add a title.");
    out.body = message(d.body, "Add the message.");
    if (t) {
        const minutes = joinDelay(Number(d.amount), d.unit);
        if (d.amount.trim() === "" || !Number.isFinite(minutes) || minutes < 0) out.delay = "Add a number.";
        else if (minutes < t.min_delay) out.delay = `At least ${delayText(t.min_delay)}.`;
        else if (minutes > maxDelay) out.delay = `Up to ${delayText(maxDelay)}.`;
    }
    if (weekly && !d.schedule.days.length) out.days = "Choose at least one day.";
    if (weekly && !d.schedule.time) out.time = "Choose a time.";
    out.open = openProblem(d.open.screen, d.open.id, d.open.url);
    return Object.fromEntries(Object.entries(out).filter(([, v]) => v)) as DraftProblems;
}

/** Ready-made starting points. */
export const IDEAS: { label: string; trigger: string; title: string; body: string; screen?: string }[] = [
    { label: "Welcome new users", trigger: "user_joined", title: "Welcome, {name}!", body: "Places near you are waiting. Open the map to find your first one.", screen: "explore" },
    { label: "Bring people back", trigger: "user_inactive", title: "{name}, there's more to explore", body: "See what's new around you.", screen: "explore" },
    { label: "Creator approved", trigger: "creator_approved", title: "You're a SeekKrr creator, {name}!", body: "See the places that want to collab with you.", screen: "collabs_map" },
    { label: "Business approved", trigger: "business_approved", title: "{business} is on SeekKrr", body: "Post your first collab and creators can ask to visit.", screen: "business_hub" },
    { label: "Request waiting", trigger: "collab_requested", title: "{creator} is waiting for you", body: "Answer their request for {offer}." },
    { label: "Booking reminder", trigger: "booking_soon", title: "{experience} is coming up", body: "See you {when}, {name}!" },
];
