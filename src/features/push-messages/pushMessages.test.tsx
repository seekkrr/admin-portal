import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { InternalAxiosRequestConfig } from "axios";
import { api } from "@/services/api";
import { PushMessagesPage } from "./pages/PushMessagesPage";
import { OPEN_TARGETS, openInput, openProblem, openText, RECORD } from "./openTargets";
import { draftOf, EMPTY, fillIn, inputOf, problemsOf, SCHEDULE, timeText, whenText, whoText, withTrigger } from "./automations";
import { countOf, mergeRecipients, mergeUnmatched, splitEntries } from "./recipients";
import type { Trigger } from "./services/automations.service";
import { pushService } from "./services/push.service";
import { encodeWav, lengthProblem, nameFromFile } from "./soundFile";

const realAdapter = api.defaults.adapter;
const realStorage = globalThis.localStorage;
let sent: InternalAxiosRequestConfig[] = [];

beforeEach(() => {
    sent = [];
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, "localStorage", {
        configurable: true,
        value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) },
    });
    api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
        sent.push(config);
        return { status: 200, statusText: "OK", headers: {}, config, data: {} };
    };
});

afterEach(() => {
    api.defaults.adapter = realAdapter;
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: realStorage });
});

test("a pasted list splits on lines, commas and semicolons, without repeats", () => {
    assert.deepEqual(splitEntries("a@x.in, Neha  Sharma\n65f1c2aa00000000000000a1;a@x.in\n\n"), ["a@x.in", "Neha Sharma", "65f1c2aa00000000000000a1"]);
});

test("adding keeps one of each, and checking again replaces the old result", () => {
    const a = { id: "1", name: "A" };
    const b = { id: "2", name: "B" };
    assert.deepEqual(mergeRecipients([a], [a, b, b]), [a, b]);
    const old = [{ input: "neha", reason: "No user found.", candidates: [] }];
    assert.deepEqual(mergeUnmatched(old, { matched: [a], unmatched: [] }, ["neha"]), []);
    assert.equal(countOf("businesses", 1), "1 business");
    assert.equal(countOf("users", 3), "3 people");
});

test("chosen recipients go out under their own group key, never the default group", async () => {
    await pushService.broadcast({ title: "Hi", body: "Hello", group_key: "creators", recipients: ["1", "2"], sound: "silent" });
    assert.equal(sent[0]?.url, "/api/v2/notifications/broadcast");
    assert.deepEqual(JSON.parse(String(sent[0]?.data)), { title: "Hi", body: "Hello", group_key: "creators", recipients: ["1", "2"], sound: "silent" });
    await pushService.resolveRecipients("users", ["a@x.in"]);
    assert.deepEqual(JSON.parse(String(sent[1]?.data)), { audience: "users", recipients: ["a@x.in"] });
});

test("a sound becomes a 16-bit mono WAV, clipped to full volume", async () => {
    const bytes = new DataView(await encodeWav(new Float32Array([0, 1, -2]), 44100).arrayBuffer());
    const text = (at: number) => String.fromCharCode(...[0, 1, 2, 3].map((i) => bytes.getUint8(at + i)));
    assert.deepEqual([text(0), text(8), text(36)], ["RIFF", "WAVE", "data"]);
    assert.deepEqual([bytes.byteLength, bytes.getUint32(4, true), bytes.getUint32(24, true), bytes.getUint32(40, true)], [50, 42, 44100, 6]);
    assert.deepEqual([bytes.getInt16(44, true), bytes.getInt16(46, true), bytes.getInt16(48, true)], [0, 32767, -32767]);
});

test("a sound over the limit says how long it is", () => {
    assert.equal(lengthProblem(29, 29), null);
    assert.match(lengthProblem(31.24, 29) ?? "", /31\.2 seconds\. The limit is 29/);
    assert.ok(lengthProblem(0, 29));
    assert.equal(nameFromFile("temple_bell-final.mp3", 40), "temple bell final");
});

test("what a tap opens: each kind asks for what it needs, and sends only that", () => {
    assert.equal(openInput("", "x", "y"), undefined);
    assert.equal(openProblem("", "", ""), undefined);
    assert.deepEqual(openInput("explore", "x", "y"), { screen: "explore" });
    assert.deepEqual(openInput("place", "p1", "y"), { screen: "place", id: "p1" });
    assert.deepEqual(openInput("web", "x", " https://seekkrr.com/blog "), { screen: "web", url: "https://seekkrr.com/blog" });
    assert.equal(openProblem("place", "", ""), "Choose a place.");
    assert.equal(openProblem("person", "", ""), "Choose a person.");
    assert.equal(openProblem("place", "p1", ""), undefined);
    for (const bad of ["", "seekkrr.com", "http://seekkrr.com", "javascript:alert(1)", "https://a b.com"]) assert.ok(openProblem("web", "", bad), bad);
    assert.equal(openProblem("web", "", "https://seekkrr.com"), undefined);
    assert.equal(openText({ screen: "web", url: "https://seekkrr.com" }), "Web page: https://seekkrr.com");
    assert.ok(!OPEN_TARGETS.some((g) => g.targets.some((t) => t.screen === "event")));
});

test("an automatic push says when it goes out and who gets it", () => {
    const trigger = (id: string, extra: Partial<Trigger> = {}): Trigger => ({ id, group: "G", label: "A collab is approved", who: "The creator", words: ["name"], opens: null, before: false, min_delay: 0, delay: 0, ...extra });
    const triggers = [trigger("a", { opens: "This collab", delay: 120 }), trigger("b", { label: "A booking is coming up", before: true, min_delay: 15 })];
    assert.equal(whenText({ trigger: "a", delay_minutes: 0, schedule: null }, triggers), "A collab is approved: right away");
    assert.equal(whenText({ trigger: "a", delay_minutes: 90, schedule: null }, triggers), "A collab is approved: 90 minutes after");
    assert.equal(whenText({ trigger: "b", delay_minutes: 1440, schedule: null }, triggers), "A booking is coming up: 1 day before");
    const weekly = { trigger: SCHEDULE, delay_minutes: 0, schedule: { days: [3, 0], time: "18:05", audience: "creators" as const } };
    assert.equal(whenText(weekly, triggers), "Mon, Thu at 6:05 PM");
    assert.equal(whoText(weekly, triggers), "All creators");
    assert.equal(timeText("00:30"), "12:30 AM");

    // Picking what starts it brings its usual delay and opens what it's about.
    const picked = withTrigger(EMPTY, "a", triggers);
    assert.deepEqual([picked.amount, picked.unit, picked.open.screen], ["2", "hours", RECORD]);
    assert.equal(withTrigger(picked, "b", triggers).open.screen, "");

    const good = { ...picked, name: " Yes ", title: "Hi {name}", body: "Hello" };
    assert.deepEqual(problemsOf(good, triggers, 129600), {});
    assert.deepEqual(inputOf(good), { name: "Yes", trigger: "a", title: "Hi {name}", body: "Hello", delay_minutes: 120, schedule: null, open: { screen: RECORD }, sound: null, daytime_only: true, once_days: 0, enabled: true });
    assert.deepEqual(Object.keys(problemsOf(EMPTY, triggers, 129600)).sort(), ["body", "name", "title", "trigger"]);
    assert.equal(problemsOf({ ...good, body: "{place}" }, triggers, 129600).body, "{place} can't be used here.");
    assert.equal(problemsOf({ ...good, trigger: "b", amount: "5", unit: "minutes" }, triggers, 129600).delay, "At least 15 minutes.");
    assert.ok(problemsOf({ ...good, amount: "" }, triggers, 129600).delay);
    assert.ok(problemsOf({ ...good, title: "Hi", trigger: SCHEDULE }, triggers, 129600).days);
    assert.equal(fillIn("Hi {name}, {nope}"), "Hi Asha, {nope}");
});

test("editing an automatic push and saving it unchanged sends the same thing back", () => {
    const base = { name: "R", trigger: "a", title: "T", body: "B", delay_minutes: 90, schedule: null, open: { screen: "place", id: "p1" }, sound: "silent", daytime_only: false, once_days: 14, enabled: false };
    const saved = { ...base, id: "1", next_run_at: null, sent_30d: 0, last_sent_at: null };
    assert.deepEqual(inputOf(draftOf(saved)), base);
});

function render(tab: string): string {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(["push-sound"], {
        sound: "seekkrr",
        options: [{ id: "seekkrr", label: "SeekKrr sound" }, { id: "silent", label: "Silent" }, { id: "b1", label: "Temple bell", custom: true, url: "https://img.test/b1.wav", seconds: 1.2 }],
        limits: { seconds: 29, sounds: 10, label: 40 },
    });
    client.setQueryData(["push-scheduled"], [
        { id: "s1", group_key: "creators", title: "Meetup", body: "Sunday", image: null, long_body: null, send_at: "2027-01-05T10:00:00Z", status: "pending", created_at: null, sent_at: null, sound: null, open: { screen: "place", id: "p1", name: "Cafe Appas", url: null },
          recipients: [{ id: "1", name: "Tara Iyer" }, { id: "2", name: "Om Rao" }, { id: "3", name: "Sia Das" }] },
    ]);
    client.setQueryData(["push-automations"], {
        automations: [{ id: "a1", name: "Say yes", trigger: "a", title: "T", body: "B", delay_minutes: 0, schedule: null, open: null, sound: null, daytime_only: true, once_days: 0, enabled: true, next_run_at: null, sent_30d: 3, last_sent_at: "2026-12-28T10:00:00Z" }],
        builtins: [{ key: "collab_approved", group: "Collabs", label: "Request approved", who: "The creator", words: ["business"], editable: true, default_title: "x", default_body: "y", title: "z", body: "y", sound: null, enabled: false, changed: true }],
        triggers: [{ id: "a", group: "Collabs", label: "A collab is approved", who: "The creator", words: [], opens: null, before: false, min_delay: 0, delay: 0 }],
        limits: { rules: 50, delay_minutes: 129600, once_days: 90 },
    });
    const original = console.error;
    console.error = () => {};
    try {
        return renderToStaticMarkup(
            <QueryClientProvider client={client}>
                <StaticRouter location={`/push-messages?tab=${tab}`}>
                    <PushMessagesPage />
                </StaticRouter>
            </QueryClientProvider>
        );
    } finally {
        console.error = original;
    }
}

const TAB_TEXT: Record<string, string[]> = {
    send: ["People I choose", "Creators I choose", "Businesses I choose", "When tapped, open", "Just the app", "Tap opens: The app", "More options", "Default (SeekKrr sound)", "Later"],
    automatic: ["Say yes", "A collab is approved: right away", "Sent 3 times in 30 days", "Request approved", "Changed"],
    scheduled: ["3 creators", "Tara Iyer, Om Rao +1", "Place: Cafe Appas"],
    sounds: ["Sound for every push", "Play Temple bell", "Remove Temple bell", "Up to 29 seconds", "Up to 10 added sounds (1 so far)", "MP3, WAV or M4A, up to 20 MB"],
};
for (const [tab, texts] of Object.entries(TAB_TEXT)) {
    test(`the ${tab} tab shows its own things`, () => {
        const html = render(tab);
        for (const text of texts) assert.ok(html.includes(text), text);
        if (tab !== "sounds") assert.ok(!html.includes("Sound for every push"));
    });
}
