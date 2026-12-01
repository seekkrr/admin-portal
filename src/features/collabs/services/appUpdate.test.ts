import { test } from "node:test";
import assert from "node:assert/strict";
import { toAppUpdate } from "./platform-config.service";

test("a platform missing from the reply has no minimum", () => {
    const s = toAppUpdate({ success: true });
    assert.deepEqual(s, {
        android: { min_version: null, store_url: "" },
        ios: { min_version: null, store_url: "" },
        updated_at: null,
    });
});

test("each platform keeps its own minimum and store link", () => {
    const s = toAppUpdate({
        android: { min_version: "3.0.5", store_url: "https://play.google.com/store/apps/details?id=com.seekkrr.app" },
        ios: { min_version: "", store_url: "https://apps.apple.com/in/app/seekkrr/id6813190942" },
        updated_at: "2026-12-02T09:00:00Z",
    });
    assert.equal(s.android.min_version, "3.0.5");
    assert.equal(s.ios.min_version, null);          // "" means nobody is forced
    assert.ok(s.ios.store_url.includes("id6813190942"));
    assert.equal(s.updated_at, "2026-12-02T09:00:00Z");
});
