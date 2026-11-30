import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Route, Routes } from "react-router-dom";
import { StaticRouter } from "react-router-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { InternalAxiosRequestConfig } from "axios";
import { api } from "@/services/api";
import { qrCodeOf, qrCodesService, qrStatsOf } from "./services/qr-codes.service";
import { applicationLabel, methodLabel, qrFileName, qrPollInterval, QR_POLL_MS } from "./components/qrDisplay";
import { printScale, PRINT_PX, qrPngDataUrl, qrSvg } from "./qrImage";
import { qrKeys } from "./hooks";
import { QrCodesPage } from "./pages/QrCodesPage";
import { QrCodeDetailPage } from "./pages/QrCodeDetailPage";
import type { QrCodeAdmin, QrCodeUsersPage } from "./types";

/** A QrCodeAdmin exactly as the contract describes it. */
const RAW_QR = {
    id: "65f1c2aa00000000000000a1",
    code: "ab12cd34",
    url: "https://seekkrr.com/q/ab12cd34",
    name: "Cafe de Bir, counter",
    place_type: "cafe",
    audience: "creator",
    notes: "Next to the till",
    business_id: "65f1c2aa00000000000000b2",
    business_name: "Cafe de Bir",
    active: true,
    created_at: "2026-11-20T10:00:00",
    updated_at: "2026-11-21T10:00:00",
    stats: {
        scans_total: 40,
        scans_android: 25,
        scans_ios: 12,
        scans_desktop: 3,
        already_installed: 6,
        installed_via_qr: 14,
        not_installed: 23,
        logins_total: 12,
        new_users: 8,
        existing_users: 4,
        creator_applied: 5,
        creator_approved: 2,
        business_applied: 1,
        last_scan_at: "2026-11-30T09:00:00Z",
    },
};

const RAW_USERS = {
    items: [
        {
            user_id: "65f1c2aa00000000000000c1",
            name: "Riya Sharma",
            email: "riya@example.com",
            joined_at: "2026-11-29T08:00:00Z",
            attributed_at: "2026-11-29T08:05:00Z",
            new_user: true,
            method: "install_referrer",
            creator_status: "pending",
            business_status: "none",
        },
        {
            user_id: "65f1c2aa00000000000000c2",
            name: "Arjun Mehta",
            email: "arjun@example.com",
            joined_at: "2025-02-01T08:00:00Z",
            attributed_at: "2026-11-28T08:05:00Z",
            new_user: false,
            method: "ios_match",
            creator_status: "approved",
            business_status: "rejected",
        },
    ],
    total: 2,
};

let sent: InternalAxiosRequestConfig[] = [];
const realAdapter = api.defaults.adapter;

/**
 * Answer the shared client's requests here (nothing goes to the network). A
 * fake adapter, so the real interceptors and JSON encoding still run.
 */
function replyWith(...replies: unknown[]) {
    const queue = [...replies];
    api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
        sent.push(config);
        return { status: 200, statusText: "OK", headers: {}, config, data: queue.shift() ?? {} };
    };
}

function withoutServerWarnings<T>(render: () => T): T {
    const original = console.error;
    console.error = (...args: unknown[]) => {
        if (typeof args[0] === "string" && args[0].includes("useLayoutEffect does nothing on the server")) return;
        original(...args);
    };
    try {
        return render();
    } finally {
        console.error = original;
    }
}

function render(location: string, client: QueryClient, routes: ReactNode): string {
    const html = withoutServerWarnings(() =>
        renderToStaticMarkup(
            <QueryClientProvider client={client}>
                <StaticRouter location={location}>
                    <Routes>{routes}</Routes>
                </StaticRouter>
            </QueryClientProvider>
        )
    );
    client.clear();
    return html.replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
}

describe("QR posters", () => {
    beforeEach(() => {
        sent = [];
        Object.defineProperty(globalThis, "localStorage", {
            configurable: true,
            writable: true,
            value: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
        });
    });

    afterEach(() => {
        api.defaults.adapter = realAdapter;
    });

    describe("service (admin contract)", () => {
        test("list: GET /api/v2/admin/qr-codes, ?search only when typed", async () => {
            replyWith({ items: [RAW_QR] }, { items: [] });
            const items = await qrCodesService.list("");
            await qrCodesService.list("  bir ");
            assert.equal(sent[0]?.method, "get");
            assert.equal(sent[0]?.url, "/api/v2/admin/qr-codes");
            assert.equal(sent[0]?.params, undefined);
            assert.deepEqual(sent[1]?.params, { search: "bir" });
            assert.equal(items.length, 1);
            assert.equal(items[0]?.code, "ab12cd34");
            assert.equal(items[0]?.stats.logins_total, 12);
        });

        test("create: POST the form; get, update and users hit /{id}", async () => {
            replyWith(RAW_QR, RAW_QR, { ...RAW_QR, active: false }, RAW_USERS);
            await qrCodesService.create({ name: "Cafe de Bir, counter", place_type: "cafe", audience: "creator" });
            await qrCodesService.getById(RAW_QR.id);
            const off = await qrCodesService.update(RAW_QR.id, { active: false });
            const users = await qrCodesService.listUsers(RAW_QR.id, 2, 25);

            assert.equal(sent[0]?.method, "post");
            assert.equal(sent[0]?.url, "/api/v2/admin/qr-codes");
            assert.deepEqual(JSON.parse(String(sent[0]?.data)), { name: "Cafe de Bir, counter", place_type: "cafe", audience: "creator" });
            assert.equal(sent[1]?.url, `/api/v2/admin/qr-codes/${RAW_QR.id}`);
            assert.equal(sent[2]?.method, "patch");
            assert.deepEqual(JSON.parse(String(sent[2]?.data)), { active: false });
            assert.equal(off.active, false);
            assert.equal(sent[3]?.url, `/api/v2/admin/qr-codes/${RAW_QR.id}/users`);
            assert.deepEqual(sent[3]?.params, { page: 2, page_size: 25 });
            assert.equal(users.total, 2);
            assert.equal(users.items[1]?.method, "ios_match");
            assert.equal(users.items[1]?.business_status, "rejected");
        });

        test("missing stats count as 0; not_installed falls back to phone scans − installs", () => {
            const s = qrStatsOf({ scans_android: 5, scans_ios: 2, installed_via_qr: 3 });
            assert.equal(s.scans_total, 0);
            assert.equal(s.not_installed, 4);
            assert.equal(s.last_scan_at, null);
            assert.equal(qrStatsOf({ scans_android: 1, installed_via_qr: 3 }).not_installed, 0);
            assert.equal(qrStatsOf(RAW_QR.stats).not_installed, 23);
        });

        test("unknown enums fall back; a missing url is built from the code", () => {
            const qr = qrCodeOf({ _id: "x1", code: "zz99yy88", name: "Poster", place_type: "temple", audience: "everyone" });
            assert.equal(qr.id, "x1");
            assert.equal(qr.place_type, "other");
            assert.equal(qr.audience, "general");
            assert.equal(qr.url, "https://seekkrr.com/q/zz99yy88");
            assert.equal(qr.active, true);
        });
    });

    describe("display", () => {
        test("came-via methods in plain words", () => {
            assert.equal(methodLabel("app_link"), "App link");
            assert.equal(methodLabel("install_referrer"), "Play Store");
            assert.equal(methodLabel("ios_match"), "iPhone match");
            assert.equal(methodLabel("app_clip"), "App Clip");
            assert.equal(methodLabel("something_new"), "Something new");
            assert.equal(applicationLabel("none"), null);
            assert.equal(applicationLabel("approved"), "Approved");
        });

        test("download names come from the QR name", () => {
            assert.equal(qrFileName("Café de Bir, counter!", "AB12CD34", "png"), "qr-cafe-de-bir-counter-ab12cd34.png");
            assert.equal(qrFileName("???", "ab12cd34", "svg"), "qr-ab12cd34.svg");
        });

        test("polls every 10 s; stops for a missing route or a first load that failed", () => {
            const shown = qrCodeOf(RAW_QR);
            assert.equal(QR_POLL_MS, 10_000);
            assert.equal(qrPollInterval({ state: { error: null, data: undefined } }), 10_000);
            assert.equal(qrPollInterval({ state: { error: null, data: shown } }), 10_000);
            // A failed refresh of numbers already on screen keeps polling.
            assert.equal(qrPollInterval({ state: { error: new Error("Network Error"), data: shown } }), 10_000);
            // Unknown QR: nothing on screen, so don't flip back to "Loading" every 10 s.
            assert.equal(qrPollInterval({ state: { error: new Error("QR code not found"), data: undefined } }), false);
            assert.equal(qrPollInterval({ state: { error: new Error("Not Found"), data: shown } }), false);
        });
    });

    describe("QR image", () => {
        test("SVG for any size, PNG at least 2048 px with whole-pixel modules", async () => {
            const svg = await qrSvg(RAW_QR.url);
            assert.match(svg, /^<svg[\s\S]*<\/svg>\s*$/);

            const scale = printScale(RAW_QR.url);
            assert.ok(Number.isInteger(scale));
            const dataUrl = await qrPngDataUrl(RAW_QR.url);
            assert.match(dataUrl, /^data:image\/png;base64,/);
            // PNG header: width and height are the big-endian words at bytes 16 and 20.
            const png = new DataView(Uint8Array.from(atob(dataUrl.split(",")[1] ?? ""), (c) => c.charCodeAt(0)).buffer);
            const width = png.getUint32(16);
            const height = png.getUint32(20);
            assert.ok(width >= PRINT_PX, `PNG is ${width}px wide`);
            assert.equal(width, height);
            assert.equal(width % scale, 0);
        });
    });

    describe("pages", () => {
        test("list: every count column, with the new / existing split", () => {
            const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
            client.setQueryData<QrCodeAdmin[]>(qrKeys.list(""), [qrCodeOf(RAW_QR), qrCodeOf({ ...RAW_QR, id: "q2", code: "zz99yy88", name: "Hostel lobby", active: false, stats: {} })]);
            const html = render("/qr-codes", client, <Route path="/qr-codes" element={<QrCodesPage />} />);

            for (const header of ["Place type", "Audience", "Scanned", "Already had the app", "Installed through this QR", "Didn't install", "Logged in (new / existing)", "Applied as creator", "Active", "Last scan"]) {
                assert.ok(html.includes(header), `header ${header}`);
            }
            assert.ok(html.includes("QR posters"));
            assert.ok(html.includes("New QR"));
            assert.ok(html.includes('href="/qr-codes/65f1c2aa00000000000000a1"'));
            assert.ok(html.includes("Cafe de Bir, counter"));
            assert.ok(html.includes("(8 / 4)"));
            assert.ok(html.includes("2 approved"));
            assert.ok(html.includes("Never"), "a QR with no scans");
            assert.ok(html.includes("Inactive"));
            assert.ok(html.includes("updates every 10 seconds"));
        });

        test("detail: stat cards, downloads, and the people who logged in", () => {
            const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
            const qr = qrCodeOf(RAW_QR);
            client.setQueryData(qrKeys.detail(qr.id), qr);
            client.setQueryData<QrCodeUsersPage>(qrKeys.users(qr.id, 1, 25), {
                items: RAW_USERS.items.map((u) => ({ ...u })) as QrCodeUsersPage["items"],
                total: 2,
            });
            const html = render(`/qr-codes/${qr.id}`, client, <Route path="/qr-codes/:qrId" element={<QrCodeDetailPage />} />);

            for (const label of ["Scanned", "Already had the app", "Installed through this QR", "Scanned but didn't install", "Logged in", "Applied as creator", "Applied as business"]) {
                assert.ok(html.includes(label), `stat ${label}`);
            }
            assert.ok(html.includes("Android 25 · iPhone 12 · desktop 3"));
            assert.ok(html.includes("8 new · 4 existing"));
            assert.ok(html.includes("Download PNG"));
            assert.ok(html.includes("Download SVG"));
            assert.ok(html.includes("Copy link"));
            assert.ok(html.includes("https://seekkrr.com/q/ab12cd34"));
            assert.ok(html.includes("Creator posters open the app on the creator sign-up."));
            assert.ok(html.includes('href="/collabs/businesses/65f1c2aa00000000000000b2"'));
            assert.ok(html.includes("Deactivate"));
            // People table
            assert.ok(html.includes('href="/users/65f1c2aa00000000000000c1"'));
            assert.ok(html.includes("Riya Sharma"));
            assert.ok(html.includes("Play Store"));
            assert.ok(html.includes("iPhone match"));
            assert.ok(html.includes(">New<"));
            assert.ok(html.includes(">Existing<"));
            assert.ok(html.includes("Pending"));
            assert.ok(html.includes("Rejected"));
        });

        test("detail: an inactive QR offers Reactivate", () => {
            const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
            const qr = qrCodeOf({ ...RAW_QR, active: false });
            client.setQueryData(qrKeys.detail(qr.id), qr);
            client.setQueryData<QrCodeUsersPage>(qrKeys.users(qr.id, 1, 25), { items: [], total: 0 });
            const html = render(`/qr-codes/${qr.id}`, client, <Route path="/qr-codes/:qrId" element={<QrCodeDetailPage />} />);
            assert.ok(html.includes("Reactivate"));
            assert.ok(html.includes("Nobody has logged in through this QR yet."));
            assert.ok(html.includes("scans don't count"));
        });
    });
});
