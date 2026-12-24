import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { InternalAxiosRequestConfig } from "axios";
import { api } from "@/services/api";
import { PushMessagesPage } from "./pages/PushMessagesPage";
import { countOf, mergeRecipients, mergeUnmatched, splitEntries } from "./recipients";
import { pushService } from "./services/push.service";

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

test("the page offers each audience, the sound setting, and names scheduled recipients", () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(["push-sound"], { sound: "seekkrr", options: [{ id: "seekkrr", label: "SeekKrr sound" }, { id: "silent", label: "Silent" }] });
    client.setQueryData(["push-scheduled"], [
        { id: "s1", group_key: "creators", title: "Meetup", body: "Sunday", image: null, long_body: null, send_at: "2027-01-05T10:00:00Z", status: "pending", created_at: null, sent_at: null, sound: null,
          recipients: [{ id: "1", name: "Tara Iyer" }, { id: "2", name: "Om Rao" }, { id: "3", name: "Sia Das" }] },
    ]);
    const original = console.error;
    console.error = () => {};
    let html = "";
    try {
        html = renderToStaticMarkup(
            <QueryClientProvider client={client}>
                <StaticRouter location="/push-messages">
                    <PushMessagesPage />
                </StaticRouter>
            </QueryClientProvider>
        );
    } finally {
        console.error = original;
    }
    for (const text of ["People I choose", "Creators I choose", "Businesses I choose", "Default (SeekKrr sound)", "Sound for every push", "3 creators", "Tara Iyer, Om Rao +1"]) {
        assert.ok(html.includes(text), text);
    }
});
