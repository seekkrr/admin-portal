import type { SearchType } from "@/features/search/search.service";
import type { PushOpen } from "./services/push.service";

export interface OpenTarget {
    /** The backend's name for the screen (push_target_service.py). */
    screen: string;
    label: string;
    /** The record to pick, for a screen that shows one. */
    record?: SearchType;
    hint?: string;
}

export interface OpenChoice {
    screen: string;
    id: string;
    /** The chosen record's name, for the preview. */
    name: string;
    url: string;
}

/** Whatever an automatic push is about: the collab, booking or place. */
export const RECORD = "record";

export const NO_CHOICE: OpenChoice = { screen: "", id: "", name: "", url: "" };

/** What a tapped push can open, grouped as in the picker. */
export const OPEN_TARGETS: { group: string; targets: OpenTarget[] }[] = [
    {
        group: "One thing",
        targets: [
            { screen: "place", label: "A place", record: "place" },
            { screen: "experience", label: "An experience", record: "experience" },
            { screen: "person", label: "A person's profile", record: "user" },
            { screen: "region", label: "A region on the map", record: "region" },
            { screen: "quest", label: "A quest", record: "quest" },
            { screen: "web", label: "A web page", hint: "Opens in the phone's browser." },
        ],
    },
    {
        group: "For everyone",
        targets: [
            { screen: "explore", label: "Explore map" },
            { screen: "collabs_map", label: "Places with open collabs" },
            { screen: "discover", label: "Discover" },
            { screen: "timeline", label: "Timeline" },
            { screen: "bookings", label: "My bookings" },
            { screen: "profile", label: "Their profile" },
            { screen: "creator_apply", label: "Become a creator", hint: "Someone who already applied sees their creator profile." },
            { screen: "business_apply", label: "Become a business", hint: "Someone who already has a business sees its dashboard." },
        ],
    },
    {
        group: "For creators",
        targets: [
            { screen: "my_collabs", label: "My collabs" },
            { screen: "creator_inbox", label: "Messages with businesses" },
            { screen: "instagram", label: "Instagram", hint: "Asks them to connect it, or shows their numbers if it's connected." },
            { screen: "youtube", label: "YouTube", hint: "Asks them to connect it, or shows their numbers if it's connected." },
        ],
    },
    {
        group: "For businesses",
        targets: [
            { screen: "business_hub", label: "Business dashboard" },
            { screen: "business_requests", label: "Collab requests and messages" },
            { screen: "business_bookings", label: "Experience bookings" },
        ],
    },
];

const ALL = OPEN_TARGETS.flatMap((g) => g.targets);

export const openTarget = (screen: string | null | undefined): OpenTarget | undefined => ALL.find((t) => t.screen === screen);

/** Whether a link is one phones will open: https, with a host. */
export function isWebPage(url: string): boolean {
    try {
        const u = new URL(url.trim());
        return u.protocol === "https:" && !!u.hostname && !/\s/.test(url.trim());
    } catch {
        return false;
    }
}

/** What's missing from the choice, or undefined when it can be sent. */
export function openProblem(screen: string, id: string, url: string): string | undefined {
    const target = openTarget(screen);
    if (target?.record && !id) return `Choose ${target.label.toLowerCase().replace("person's profile", "person")}.`;
    if (screen === "web" && !isWebPage(url)) return "Add a full link that starts with https://";
    return undefined;
}

/** The choice as the API takes it; undefined = just open the app. */
export function openInput(screen: string, id: string, url: string): PushOpen | undefined {
    if (screen === RECORD) return { screen };
    const target = openTarget(screen);
    if (!target) return undefined;
    if (target.record) return { screen, id };
    return screen === "web" ? { screen, url: url.trim() } : { screen };
}

/** "Place: Cafe Appas", "Web page: https://…", "Explore map" or "The app". */
export function openText(open: PushOpen | null | undefined): string {
    if (!open) return "The app";
    if (open.screen === RECORD) return open.name || "What it's about";
    const label = openTarget(open.screen)?.label ?? open.screen;
    const detail = open.name || open.url;
    const noun = label.replace(/^An? /, "");
    return detail ? `${noun.charAt(0).toUpperCase()}${noun.slice(1)}: ${detail}` : label;
}
