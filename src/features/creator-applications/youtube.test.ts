import { test } from "node:test";
import assert from "node:assert/strict";
import { percent, youtubeChannelUrl, youtubeStatus, ytCount } from "./youtube";
import { isYouTubeDeliverable } from "@/features/collabs/utils";

test("each YouTube connection status has a label, and no connection reads not connected", () => {
    assert.deepEqual(youtubeStatus("active"), { label: "Connected", tone: "good" });
    assert.equal(youtubeStatus("needs_reconnect").label, "Needs reconnect");
    assert.equal(youtubeStatus("revoked").tone, "bad");
    assert.equal(youtubeStatus("disconnected").label, "Disconnected");
    assert.equal(youtubeStatus(undefined).label, "Not connected");
    assert.equal(youtubeStatus("something_new").label, "Something new");
});

test("YouTube numbers read in Indian grouping, a dash when missing", () => {
    assert.equal(ytCount(1234567), "12,34,567");
    assert.equal(ytCount(0), "0");
    assert.equal(ytCount(null), "—");
    assert.equal(percent(0.052), "5.2%");
});

test("the channel link uses the handle, else the channel id", () => {
    assert.equal(youtubeChannelUrl("@seekkrr"), "https://youtube.com/@seekkrr");
    assert.equal(youtubeChannelUrl("seekkrr", "UC123"), "https://youtube.com/@seekkrr");
    assert.equal(youtubeChannelUrl(null, "UC123"), "https://youtube.com/channel/UC123");
    assert.equal(youtubeChannelUrl("  ", null), null);
});

test("a deliverable counts as YouTube by its numbers, its check, or its link", () => {
    const check = (platform: string | null) => ({ ok: true, platform, author: null, thumbnail: null, reason: "connected_account" });
    assert.equal(isYouTubeDeliverable({ url: "https://instagram.com/p/x", auto_check: null, youtube: { views: 3 } }), true);
    assert.equal(isYouTubeDeliverable({ url: "https://example.com", auto_check: check("YouTube") }), true);
    assert.equal(isYouTubeDeliverable({ url: "https://youtube.com/shorts/abc", auto_check: check("instagram") }), false);
    assert.equal(isYouTubeDeliverable({ url: "https://youtu.be/abc", auto_check: null }), true);
    assert.equal(isYouTubeDeliverable({ url: "https://www.youtube.com/shorts/abc", auto_check: check(null) }), true);
    assert.equal(isYouTubeDeliverable({ url: "https://instagram.com/reel/abc", auto_check: null }), false);
});
