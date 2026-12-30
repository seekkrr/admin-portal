import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { Route, Routes } from "react-router-dom";
import { StaticRouter } from "react-router-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { InternalAxiosRequestConfig } from "axios";
import { api } from "@/services/api";
import { useAuthStore } from "@/store/auth.store";
import type { Marker, MarkerApplicationDetail } from "@/types";
import { markersService } from "./services/markers.service";
import { MarkerOwnerTab } from "./components/marker-detail/MarkerOwnerTab";
import { MarkerApplicationDetailPage } from "./pages/MarkerApplicationDetailPage";

const ID = "65f1c2aa00000000000000a1";
const APP = {
    id: ID,
    user_id: "65f1c2aa00000000000000c1",
    status: "pending",
    proposed_title: "Appa's Cafe",
    proposed_categories: ["Food"],
    proposed_location: { type: "Point", coordinates: [76.72, 32.05] },
    additional_info: null,
    photos: [],
    place: {
        id: ID,
        title: "Appa's Cafe",
        status: "pending",
        categories: ["Food"],
        sub_categories: [],
        region_name: "Bir",
        contact: "+91 98765",
        location: { type: "Point", coordinates: [76.72, 32.05] },
        media: [],
    },
    business: { id: "65f1c2aa00000000000000b2", name: "Appa House" },
    requested_by_business: null,
} as unknown as MarkerApplicationDetail;

function render(application: MarkerApplicationDetail, tab = "details"): string {
    const client = new QueryClient();
    client.setQueryData(["marker-application-detail", ID], application);
    const original = console.error;
    console.error = (...args: unknown[]) => {
        if (!String(args[0]).includes("useLayoutEffect does nothing on the server")) original(...args);
    };
    try {
        return renderToStaticMarkup(
            <QueryClientProvider client={client}>
                <StaticRouter location={`/markers/applications/${ID}?tab=${tab}`}>
                    <Routes>
                        <Route path="/markers/applications/:appId" element={<MarkerApplicationDetailPage />} />
                    </Routes>
                </StaticRouter>
            </QueryClientProvider>
        ).replace(/&#x27;/g, "'");
    } finally {
        console.error = original;
        client.clear();
    }
}

describe("Place request page", () => {
    const realAdapter = api.defaults.adapter;
    // Server rendering reads the store's initial state.
    const initial = useAuthStore.getInitialState();
    const realUser = initial.user;

    beforeEach(() => {
        Object.defineProperty(globalThis, "localStorage", {
            configurable: true,
            writable: true,
            value: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
        });
        initial.user = { _id: "u1", role: ["moderator"] } as unknown as typeof realUser;
    });
    afterEach(() => {
        initial.user = realUser;
        api.defaults.adapter = realAdapter;
    });

    test("a waiting request opens as an editable place, with Approve and Reject", () => {
        const html = render(APP);
        assert.match(html, /value="Appa's Cafe"/);
        assert.match(html, /value="\+91 98765"/);
        assert.match(html, /Approve/);
        assert.match(html, /Reject/);
        assert.doesNotMatch(html, />Status</);
        assert.doesNotMatch(html, /<input[^>]*maxLength="300"[^>]*disabled/i);
    });

    test("the Business tab shows the assigned business and a picker", () => {
        const html = render(APP, "business");
        assert.match(html, /Appa House/);
        assert.match(html, /Assign a business/);
        assert.match(html, /Copy place details to business/);
    });

    test("only admins, on a request with no business, can create one from the place", async () => {
        assert.doesNotMatch(render({ ...APP, business: null }, "business"), /Create and assign/);
        initial.user = { _id: "u1", role: ["admin"] } as unknown as typeof realUser;
        assert.match(render({ ...APP, business: null }, "business"), /Create and assign/);
        assert.doesNotMatch(render(APP, "business"), /Create and assign/);

        const sent: InternalAxiosRequestConfig[] = [];
        api.defaults.adapter = async (config) => {
            sent.push(config);
            return { status: 201, statusText: "Created", headers: {}, config, data: { application: APP } };
        };
        await markersService.createApplicationBusiness(ID, { name: "Appa" });
        assert.equal(sent[0]?.method, "post");
        assert.equal(sent[0]?.url, `/api/v2/markers/applications/${ID}/business`);
    });

    test("the live place's Owner tab creates, or copies details to, its business", () => {
        const owner = (business: { id: string; name: string } | null) =>
            renderToStaticMarkup(
                <QueryClientProvider client={new QueryClient()}>
                    <StaticRouter location="/">
                        <MarkerOwnerTab marker={{ ...(APP.place as Marker), status: "approved", business }} canEdit onSaved={() => {}} />
                    </StaticRouter>
                </QueryClientProvider>
            );
        assert.match(owner(null), /Create and link/);
        assert.doesNotMatch(owner(null), /Copy place details/);
        assert.match(owner({ id: "65f1c2aa00000000000000b2", name: "Appa House" }), /Appa House[\s\S]*Copy place details to business/);
    });

    test("a decided request is read-only", () => {
        const html = render({ ...APP, status: "rejected" });
        assert.match(html, /<input[^>]*disabled[^>]*value="Appa's Cafe"|<input[^>]*value="Appa's Cafe"[^>]*disabled/);
        assert.doesNotMatch(html, /Approve</);
        assert.doesNotMatch(render({ ...APP, status: "rejected" }, "business"), /Assign a business/);
    });

    test("edits are PATCHed to the request; approve reports a failed business link", async () => {
        const sent: InternalAxiosRequestConfig[] = [];
        api.defaults.adapter = async (config) => {
            sent.push(config);
            return { status: 200, statusText: "OK", headers: {}, config, data: { application: APP, business_link_failed: true } };
        };
        await markersService.updateApplication(ID, { business_id: "" });
        const approved = await markersService.approveApplication(ID);
        assert.equal(sent[0]?.method, "patch");
        assert.equal(sent[0]?.url, `/api/v2/markers/applications/${ID}`);
        assert.deepEqual(JSON.parse(String(sent[0]?.data)), { business_id: "" });
        assert.equal(approved.business_link_failed, true);
    });
});
