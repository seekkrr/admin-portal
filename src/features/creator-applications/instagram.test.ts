import { test } from "node:test";
import assert from "node:assert/strict";
import { instagramStatus, percent } from "./instagram";
import { parseUserIds } from "@/features/collabs/utils";

test("a 0..1 ratio reads as a percentage", () => {
    assert.equal(percent(0.0432), "4.3%");
    assert.equal(percent(0.23), "23%");
    assert.equal(percent(0), "0.0%");
    assert.equal(percent(null), "—");
    assert.equal(percent(undefined), "—");
});

test("each connection status has a label, and no connection reads not connected", () => {
    assert.deepEqual(instagramStatus("active"), { label: "Connected", tone: "good" });
    assert.equal(instagramStatus("needs_reconnect").label, "Needs reconnect");
    assert.equal(instagramStatus("revoked").tone, "bad");
    assert.equal(instagramStatus(null).label, "Not connected");
    assert.equal(instagramStatus("something_new").label, "Something new");
});

test("pasted tester ids are split, lower-cased and checked", () => {
    const a = "64B1F0C2A9E4D3B2C1A0F9E8";
    const b = "64b1f0c2a9e4d3b2c1a0f9e9";
    assert.deepEqual(parseUserIds(`${a}, ${b}\n`), { ids: [a.toLowerCase(), b], bad: [] });
    assert.deepEqual(parseUserIds("abc 64b1f0c2a9e4d3b2c1a0f9e9z"), { ids: [], bad: ["abc", "64b1f0c2a9e4d3b2c1a0f9e9z"] });
    assert.deepEqual(parseUserIds("   "), { ids: [], bad: [] });
});
