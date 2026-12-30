import { test } from "node:test";
import assert from "node:assert/strict";
import { toFeatureFlag } from "./platform-config.service";

const base = { key: "collabs", enabled: true, regions_enabled: [], updated_at: null };

test("each platform keeps its own collabs minimum", () => {
    const f = toFeatureFlag({ ...base, min_app_version: "1.0.6", min_app_versions: { android: "3.0.5", ios: "1.0.6" } });
    assert.deepEqual(f, { ...base, min_app_versions: { android: "3.0.5", ios: "1.0.6" } });
    assert.deepEqual(toFeatureFlag({ ...base, min_app_versions: { android: "3.0.5" } }).min_app_versions, { android: "3.0.5", ios: null });
});

test("a server from before the split has one number for both", () => {
    assert.deepEqual(toFeatureFlag({ ...base, min_app_version: "1.0.1" }).min_app_versions, { android: "1.0.1", ios: "1.0.1" });
    assert.deepEqual(toFeatureFlag(base).min_app_versions, { android: null, ios: null });
});
