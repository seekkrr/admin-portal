export const API_ENDPOINTS = {
    AUTH: {
        OAUTH_LOGIN: "/api/v2/auth/oauth/login",
        LOGOUT: "/api/v2/auth/logout",
        REFRESH: "/api/v2/auth/refresh",
        VERIFY: "/api/v2/auth/verify",
    },
    QUESTS: {
        BASE: "/api/v2/quests",
        BY_ID: (id: string) => `/api/v2/quests/${id}`,
        REVIEW_QUEUE: "/api/v2/quests/review-queue",
        REVIEW_HISTORY: (id: string) => `/api/v2/quests/${id}/review`,
        APPROVE: (id: string) => `/api/v2/quests/${id}/approve`,
        REQUEST_CHANGES: (id: string) => `/api/v2/quests/${id}/request-changes`,
        REJECT: (id: string) => `/api/v2/quests/${id}/reject`,
        PAUSE: (id: string) => `/api/v2/quests/${id}/pause`,
        UNPAUSE: (id: string) => `/api/v2/quests/${id}/unpause`,
        EXPERIENCE: (id: string) => `/api/v2/quests/${id}/experience`,
    },
    EVENTS: {
        BASE: "/api/v2/events",
        ADMIN: "/api/v2/events/admin",
        BY_ID: (id: string) => `/api/v2/events/${id}`,
        STATUS: (id: string) => `/api/v2/events/${id}/status`,
        ATTENDEES: (id: string) => `/api/v2/events/${id}/attendees`,
        ANNOUNCE: (id: string) => `/api/v2/events/${id}/announce`,
        COLLABORATORS: (id: string) => `/api/v2/events/${id}/collaborators`,
    },
    TIMELINE_FILTERS: {
        BASE: "/api/v2/timeline-filters",
        BY_ID: (id: string) => `/api/v2/timeline-filters/${id}`,
    },
    CREATORS: {
        LIST: "/api/v2/creators",
        PLATFORM_STATS: "/api/v2/creators/platform-stats",
        BY_ID: (creatorId: string) => `/api/v2/creators/${creatorId}`,
        UPDATE: (creatorId: string) => `/api/v2/creators/${creatorId}`,
        STATS_UPDATE: (creatorId: string) => `/api/v2/creators/${creatorId}/stats`,
        NOTIFICATION_ACCESS_REQUESTS: "/api/v2/creators/notification-access/requests",
        NOTIFICATION_ACCESS: (creatorId: string) => `/api/v2/creators/${creatorId}/notification-access`,
        PROVISION: (userId: string) => `/api/v2/creators/provision/${userId}`,
    },
    CORE: {
        USERS: "/api/v2/users",
        USER_STATS: "/api/v2/users/stats",
        USER_EXPLORATION_PROFILES: "/api/v2/users/exploration-profiles",
        USER_BY_ID: (id: string) => `/api/v2/users/${id}`,
        BULK_ACTION: "/api/v2/users/bulk-action",
        USER_POINTS_ADD: (id: string) => `/api/v2/users/${id}/points/add`,
        USER_POINTS_DEDUCT: (id: string) => `/api/v2/users/${id}/points/deduct`,
        USER_PROMOTE_CREATOR: (id: string) => `/api/v2/users/${id}/promote-creator`,
        // Admin on/off switches (PUT { enabled, business_name? }).
        USER_ACCESS: (id: string, kind: "creator" | "business") => `/api/v2/users/${id}/${kind}`,
    },
    CREATOR_APPLICATIONS: {
        LIST: "/api/v2/creator-applications",
        BY_ID: (id: string) => `/api/v2/creator-applications/${id}`,
        APPROVE: (id: string) => `/api/v2/creator-applications/${id}/approve`,
        REJECT: (id: string) => `/api/v2/creator-applications/${id}/reject`,
        DELETE: (id: string) => `/api/v2/creator-applications/${id}`,
    },
    // A creator's Instagram connection and numbers; "Sync now".
    ADMIN_INSTAGRAM: {
        BY_USER: (userId: string) => `/api/v2/admin/instagram/${userId}`,
        SYNC: (userId: string) => `/api/v2/admin/instagram/${userId}/sync`,
    },
    // A creator's YouTube connection and numbers; "Sync now".
    ADMIN_YOUTUBE: {
        BY_USER: (userId: string) => `/api/v2/admin/youtube/${userId}`,
        SYNC: (userId: string) => `/api/v2/admin/youtube/${userId}/sync`,
    },
    NARRATIVES: {
        BASE: "/api/v2/narratives",
        CREATE: "/api/v2/narratives",
        REVIEW_QUEUE: "/api/v2/narratives/review-queue",
        BULK_APPROVE: "/api/v2/narratives/bulk-approve",
        BY_ID: (id: string) => `/api/v2/narratives/${id}`,
        BY_QUEST: (questId: string) => `/api/v2/narratives/by-attach/quest/${questId}`,
        BY_ATTACH: (attachType: string, attachId: string) => `/api/v2/narratives/by-attach/${attachType}/${attachId}`,
        // Conflict pre-check. Query with ?attach_type=<>&attach_id=<>.
        ATTACH_SUMMARY: "/api/v2/narratives/attach-summary",
        APPROVE: (id: string) => `/api/v2/narratives/${id}/approve`,
        REJECT: (id: string) => `/api/v2/narratives/${id}/reject`,
        ARCHIVE: (id: string) => `/api/v2/narratives/${id}/archive`,
        AUDIO_GENERATE: (id: string) => `/api/v2/narratives/${id}/audio/generate`,
        AUDIO_STATUS: (id: string) => `/api/v2/narratives/${id}/audio-status`,
        AUDIO_DELETE: (id: string) => `/api/v2/narratives/${id}/audio`,
    },
    // ── Section 8: Content Moderation — Markers ──
    MARKERS: {
        BASE: "/api/v2/markers",
        BY_ID: (id: string) => `/api/v2/markers/${id}`,
        APPLICATIONS: "/api/v2/markers/applications",
        APPLICATION_BY_ID: (id: string) => `/api/v2/markers/applications/${id}`,
        APPLICATION_APPROVE: (id: string) => `/api/v2/markers/applications/${id}/approve`,
        APPLICATION_REJECT: (id: string) => `/api/v2/markers/applications/${id}/reject`,
        APPLICATION_BUSINESS: (id: string) => `/api/v2/markers/applications/${id}/business`,
    },
    // ── Section 9: Content Moderation — Reviews ──
    REVIEWS: {
        BASE: "/api/v2/reviews",
        BY_ID: (id: string) => `/api/v2/reviews/${id}`,
        MODERATE: (id: string) => `/api/v2/reviews/${id}/moderate`,
        RESPOND: (id: string) => `/api/v2/reviews/${id}/respond`,
    },
    // ── Section 11: Regions & Geographic Configuration ──
    REGIONS: {
        BASE: "/api/v2/regions",
        SEARCH: "/api/v2/regions/search",
        RESOLVE: "/api/v2/regions/resolve",
        RESOLVE_OR_CREATE: "/api/v2/regions/resolve-or-create",
        BY_ID: (id: string) => `/api/v2/regions/${id}`,
        HOTSPOTS: (id: string) => `/api/v2/regions/${id}/hotspots`,
        OFFLINE: (id: string) => `/api/v2/regions/${id}/offline`,
        CROWD_METER: (id: string) => `/api/v2/regions/${id}/crowd-meter`,
        MATRIX: (id: string) => `/api/v2/regions/${id}/matrix`,
        ADMIN_WEIGHT: (id: string) => `/api/v2/regions/${id}/admin-weight`,
        MATRIX_REFRESH: (id: string) => `/api/v2/regions/${id}/matrix/refresh`,
        LINK_QUEST: (regionId: string, questId: string) => `/api/v2/regions/${regionId}/quests/${questId}`,
    },
    // Region-based explore map: which cities the app shows, in what order (admin only).
    EXPLORE: {
        ADMIN_REGIONS: "/api/v2/explore/admin/regions",
        ADMIN_ORDER: "/api/v2/explore/admin/order",
        ADMIN_REGION_BY_ID: (id: string) => `/api/v2/explore/admin/regions/${id}`,
    },
    ANALYTICS: {
        OVERVIEW: "/api/v2/analytics/overview",
        // Users
        USERS_GROWTH: "/api/v2/analytics/users/growth",
        USERS_ACTIVE: "/api/v2/analytics/users/active",
        USERS_BY_ROLE: "/api/v2/analytics/users/by-role",
        USERS_RETENTION: "/api/v2/analytics/users/retention",
        // Acquisition
        ACQUISITION_LINK_CLICKS: "/api/v2/analytics/acquisition/link-clicks",
        // Revenue
        REVENUE_TOTAL: "/api/v2/analytics/revenue/total",
        REVENUE_OVER_TIME: "/api/v2/analytics/revenue/over-time",
        REVENUE_BY_QUEST: "/api/v2/analytics/revenue/by-quest",
        PAYMENTS_FUNNEL: "/api/v2/analytics/payments/funnel",
        // Quests
        QUESTS_COMPLETION_RATE: "/api/v2/analytics/quests/completion-rate",
        QUESTS_BY_STATUS: "/api/v2/analytics/quests/by-status",
        QUESTS_TOP: "/api/v2/analytics/quests/top",
        QUESTS_APPROVAL_FUNNEL: "/api/v2/analytics/quests/approval-funnel",
        QUESTS_REVIEWS_SENTIMENT: "/api/v2/analytics/quests/reviews/sentiment",
        // Creators
        CREATORS_ACTIVE_COUNT: "/api/v2/analytics/creators/active-count",
        CREATORS_TOP: "/api/v2/analytics/creators/top",
        CREATORS_APPLICATION_FUNNEL: "/api/v2/analytics/creators/application-funnel",
        // Regions
        REGIONS_TOP: "/api/v2/analytics/regions/top",
        REGIONS_COVERAGE: "/api/v2/analytics/regions/coverage",
        // Content
        CONTENT_NARRATIVES_BY_STATUS: "/api/v2/analytics/content/narratives-by-status",
        CONTENT_TASK_COMPLETION: "/api/v2/analytics/content/task-completion-by-type",
        CONTENT_ACHIEVEMENTS: "/api/v2/analytics/content/achievements-unlock-rates",
        MARKERS_CONTRIBUTION: "/api/v2/analytics/markers/contribution",
    },
    SUPPORT_QUERIES: {
        BASE: "/api/v2/queries",
        BY_ID: (id: string) => `/api/v2/queries/${id}`,
        BULK_DELETE: "/api/v2/queries/bulk/delete",
    },
    // ── Section 7: Financial — Payout Accounts ──
    PAYOUT_ACCOUNTS: {
        LIST: "/api/v2/payout-accounts",
        CREATE: "/api/v2/payout-accounts",
        BY_ID: (id: string) => `/api/v2/payout-accounts/${id}`,
        UPDATE: (id: string) => `/api/v2/payout-accounts/${id}`,
        DELETE: (id: string) => `/api/v2/payout-accounts/${id}`,
        VERIFY: (id: string) => `/api/v2/payout-accounts/${id}/verify`,
        SET_PRIMARY: (id: string) => `/api/v2/payout-accounts/${id}/set-primary`,
    },
    // ── Section 6: Financial — Transactions ──
    TRANSACTIONS: {
        BASE: "/api/v2/transactions",
        BY_ID: (id: string) => `/api/v2/transactions/${id}`,
        CAPTURE: (id: string) => `/api/v2/transactions/${id}/capture`,
    },
    // ── Section 6: Financial — Refunds ──
    REFUNDS: {
        BASE: "/api/v2/refunds",
        BY_ID: (id: string) => `/api/v2/refunds/${id}`,
        APPROVE: (id: string) => `/api/v2/refunds/${id}/approve`,
    },
    // ── Section 7: Financial — Payouts (admin-initiated disbursements) ──
    PAYOUTS: {
        BASE: "/api/v2/payouts",
        BY_ID: (id: string) => `/api/v2/payouts/${id}`,
        PROCESS: (id: string) => `/api/v2/payouts/${id}/process`,
        FAIL: (id: string) => `/api/v2/payouts/${id}/fail`,
        CANCEL: (id: string) => `/api/v2/payouts/${id}/cancel`,
        CREATOR_SUMMARY: (creatorId: string) => `/api/v2/payouts/creators/${creatorId}/summary`,
    },
    // ── Section 6/7: Financial — Payment Events (immutable audit log) ──
    PAYMENT_EVENTS: {
        BASE: "/api/v2/payment-events",
        BY_ID: (id: string) => `/api/v2/payment-events/${id}`,
    },
    // ── Section 10: Achievements & Leaderboards ──
    ACHIEVEMENTS: {
        BASE: "/api/v2/achievements",
        EXPLORER_LEVELS: "/api/v2/achievements/explorer-levels",
        BY_ID: (id: string) => `/api/v2/achievements/${id}`,
        USER_EARNED: (userId: string) => `/api/v2/achievements/users/${userId}/earned`,
    },
    LEADERBOARDS: {
        GLOBAL: "/api/v2/leaderboards/global",
        GLOBAL_RECOMPUTE: "/api/v2/leaderboards/global/recompute",
        BY_QUEST: (id: string) => `/api/v2/leaderboards/quest/${id}`,
        BY_REGION: (id: string) => `/api/v2/leaderboards/region/${id}`,
        REGION_RECOMPUTE: (id: string) => `/api/v2/leaderboards/region/${id}/recompute`,
    },
    // ── Section 12: Task Configs & Step Rewards ──
    // Verified backend prefixes: /api/v2/tasks and /api/v2/rewards
    // (the migration spec's /task-configs & /step-rewards paths were stale).
    TASK_CONFIGS: {
        BASE: "/api/v2/tasks",
        BY_MARKER: (id: string) => `/api/v2/tasks/by-marker/${id}`,
        BY_QUEST: (id: string) => `/api/v2/tasks/by-quest/${id}`,
        BY_ID: (id: string) => `/api/v2/tasks/${id}`,
        FULL: (id: string) => `/api/v2/tasks/${id}/full`,
        TOGGLE_ACTIVE: (id: string) => `/api/v2/tasks/${id}/toggle-active`,
    },
    STEP_REWARDS: {
        BASE: "/api/v2/rewards",
        FOR_CONTEXT: "/api/v2/rewards/for-context",
        BY_ID: (id: string) => `/api/v2/rewards/${id}`,
        EVALUATE: (id: string) => `/api/v2/rewards/${id}/evaluate`,
    },
    // ── Section 14: Progress Tracking (read-only) ──
    PROGRESS: {
        BY_QUEST_USERS: (questId: string) => `/api/v2/progress/${questId}/users`,
        BY_QUEST: (questId: string) => `/api/v2/progress/${questId}`,
    },
    // ── Coupons (discount codes) ──
    COUPONS: {
        BASE: "/api/v2/coupons",
        BY_ID: (id: string) => `/api/v2/coupons/${id}`,
        REDEMPTIONS: (id: string) => `/api/v2/coupons/${id}/redemptions`,
    },
    // ── QR posters (admin): GET ?search= → {items}, POST {name, place_type, audience, notes?, business_id?},
    // GET / PATCH /{id}, GET /{id}/users?page=&page_size= → {items, total}. Stats are counted live. ──
    QR_CODES_ADMIN: {
        BASE: "/api/v2/admin/qr-codes",
        BY_ID: (id: string) => `/api/v2/admin/qr-codes/${id}`,
        USERS: (id: string) => `/api/v2/admin/qr-codes/${id}/users`,
    },
    OFFERS: {
        ADMIN_LIST: "/api/v2/offers/admin/business-offers",
        ADMIN_ANALYTICS: "/api/v2/offers/admin/business-analytics",
    },
    // ── Collabs (creator × business) ──
    BUSINESS_APPLICATIONS: {
        LIST: "/api/v2/business-applications",
        BY_ID: (id: string) => `/api/v2/business-applications/${id}`,
        APPROVE: (id: string) => `/api/v2/business-applications/${id}/approve`,
        REJECT: (id: string) => `/api/v2/business-applications/${id}/reject`,
    },
    BUSINESSES_ADMIN: {
        BASE: "/api/v2/businesses/admin",
        CATEGORIES: "/api/v2/businesses/categories",
        BY_ID: (id: string) => `/api/v2/businesses/admin/${id}`,
        OWNER: (id: string) => `/api/v2/businesses/admin/${id}/owner`,
    },
    COLLABS_ADMIN: {
        ANALYTICS: "/api/v2/admin/collabs/analytics",
        MODERATION: "/api/v2/admin/collabs/moderation",
        MODERATE: (collabId: string) => `/api/v2/admin/collabs/moderation/${collabId}`,
        COLLABS: "/api/v2/admin/collabs/collabs",
        REPORTS: "/api/v2/admin/collabs/reports",
        REPORT_RESOLVE: (id: string) => `/api/v2/admin/collabs/reports/${id}/resolve`,
        FRAUD_FLAGS: "/api/v2/admin/collabs/fraud-flags",
        FRAUD_FLAG_RESOLVE: (id: string) => `/api/v2/admin/collabs/fraud-flags/${id}/resolve`,
        APPLICATIONS: "/api/v2/admin/collabs/applications",
        APPLICATION_FORCE: (id: string) => `/api/v2/admin/collabs/applications/${id}/force`,
        CREATOR_VERIFICATIONS: "/api/v2/admin/collabs/creators/verifications",
        CREATOR_VERIFY_HANDLE: (userId: string) => `/api/v2/admin/collabs/creators/${userId}/verify-handle`,
        CREATOR_TIER: (userId: string) => `/api/v2/admin/collabs/creators/${userId}/tier`,
        PLANS: "/api/v2/admin/collabs/plans",
        PLAN_BY_CODE: (code: string) => `/api/v2/admin/collabs/plans/${code}`,
        PLAN_SYNC_RAZORPAY: (code: string) => `/api/v2/admin/collabs/plans/${code}/sync-razorpay`,
        COUPONS: "/api/v2/admin/collabs/coupons",
        SUBSCRIPTIONS: "/api/v2/admin/collabs/subscriptions",
        SUBSCRIPTION_OVERRIDE: (businessId: string) => `/api/v2/admin/collabs/subscriptions/${businessId}/override`,
        MATCH_CONFIG: "/api/v2/admin/collabs/match/config",
        MATCH_PREVIEW: "/api/v2/admin/collabs/match/preview",
        MATCH_EVALUATION: "/api/v2/admin/collabs/match/evaluation",
    },
    // Experiences (bookable tours/classes listed by businesses with features.experiences).
    EXPERIENCES_ADMIN: {
        BASE: "/api/v2/admin/experiences",
        BY_ID: (id: string) => `/api/v2/admin/experiences/${id}`,
        /** Set up a host from a user ID, business ID or email (turns Experiences on / creates the business). */
        HOSTS: "/api/v2/admin/experiences/hosts",
        /** Business-side create (staff act as owner on any business). */
        FOR_BUSINESS: (businessId: string) => `/api/v2/businesses/${businessId}/experiences`,
    },
    // Email templates — keys contain dots (layout.header, v1.interest_welcome).
    EMAIL_TEMPLATES: {
        BASE: "/api/v2/admin/email-templates",
        BY_KEY: (key: string) => `/api/v2/admin/email-templates/${encodeURIComponent(key)}`,
        PREVIEW: (key: string) => `/api/v2/admin/email-templates/${encodeURIComponent(key)}/preview`,
        TEST: (key: string) => `/api/v2/admin/email-templates/${encodeURIComponent(key)}/test`,
        RESET: (key: string) => `/api/v2/admin/email-templates/${encodeURIComponent(key)}/reset`,
        RESTORE: (key: string) => `/api/v2/admin/email-templates/${encodeURIComponent(key)}/restore`,
        DELIVERY: (key: string) => `/api/v2/admin/email-templates/${encodeURIComponent(key)}/delivery`,
    },
    PLATFORM_CONFIG: {
        FEATURES_ADMIN: "/api/v2/config/features/admin",
        FEATURE_BY_KEY: (key: string) => `/api/v2/config/features/${key}`,
        TERMS: "/api/v2/terms",
        TERMS_BY_DOC: (doc: string) => `/api/v2/terms/${doc}`,
        // GET: any signed-in user; PUT: admin|super_admin.
        PARTNER_PORTAL: "/api/v2/config/partner-portal",
        // Who gets the chat (users, creators, businesses, admin). GET: public; PUT: admin|super_admin.
        CHAT: "/api/v2/config/chat",
        // Lowest app version per platform (hard update). GET: public; PUT: admin|super_admin.
        APP_UPDATE: "/api/v2/config/app-update",
    },
    // Admin search across users, businesses, places, quests, experiences, regions
    // (header search, Ctrl/Cmd+K) and the change history (admin audit log).
    // GET ?q=&types=&limit= → { results: { user: [hit], ... } }; hit.url_path is a portal route.
    ADMIN_SEARCH: "/api/v2/admin/search",
    // GET ?entity_type=&entity_id=&actor_id=&action=&page=&page_size= → { items, total }
    ADMIN_AUDIT: "/api/v2/admin/audit",
    // ── Screens added in the rebuild (phase 2) ──
    // Push broadcast (admin): POST {title, body, group_key, recipients?, sound?, image?, long_body?, send_at?};
    // check a recipient list: POST {audience, recipients}; default sound: GET, PUT {sound};
    // added sounds: POST ?label= with the WAV as the body, DELETE /{id};
    // scheduled list (pending) and cancel.
    NOTIFICATIONS: {
        BROADCAST: "/api/v2/notifications/broadcast",
        RESOLVE_RECIPIENTS: "/api/v2/notifications/recipients/resolve",
        SOUND: "/api/v2/notifications/sound",
        SOUNDS: "/api/v2/notifications/sounds",
        SOUND_BY_ID: (id: string) => `/api/v2/notifications/sounds/${id}`,
        SCHEDULED: "/api/v2/notifications/scheduled",
        SCHEDULED_BY_ID: (id: string) => `/api/v2/notifications/scheduled/${id}`,
        // Automatic pushes: rules admins add, and the ones the app already sends (builtins).
        AUTOMATIONS: "/api/v2/notifications/automations",
        AUTOMATION_BY_ID: (id: string) => `/api/v2/notifications/automations/${id}`,
        AUTOMATION_ENABLED: (id: string) => `/api/v2/notifications/automations/${id}/enabled`,
        AUTOMATION_HISTORY: (id: string) => `/api/v2/notifications/automations/${id}/history`,
        AUTOMATION_TEST: "/api/v2/notifications/automations/test",
        AUTOMATION_PREVIEW: "/api/v2/notifications/automations/preview",
        AUTOMATION_BUILTIN: (key: string) => `/api/v2/notifications/automations/builtins/${key}`,
    },
    // Place categories (admin list/create/update; public = active only).
    CATEGORIES: {
        PUBLIC: "/api/v2/categories/public",
        ADMIN: "/api/v2/categories/admin",
        ADMIN_BY_ID: (id: string) => `/api/v2/categories/admin/${id}`,
    },
    // Partner hub admin workspace: queue counts, held chat messages, reported threads.
    PARTNER_ADMIN: {
        HUB: "/api/v2/admin/hub",
        HELD_MESSAGES: "/api/v2/admin/chat/held",
        HELD_REVIEW: (messageId: string) => `/api/v2/admin/chat/held/${messageId}`,
        THREAD: (threadId: string) => `/api/v2/admin/chat/threads/${threadId}`,
        /** Every business–creator chat (admins only; ?q=&before=&limit=). */
        CONVERSATIONS: "/api/v2/admin/conversations",
        CONVERSATION: (threadId: string) => `/api/v2/admin/conversations/${threadId}`,
    },
    // Quest bookings (admin list: ?quest_id=&user_id=&status=&page=&page_size=).
    BOOKINGS: {
        ADMIN_LIST: "/api/v2/bookings",
        BY_ID: (id: string) => `/api/v2/bookings/${id}`,
    },
    // Competition leaderboards (explorer / creator / crowd favourite) and their rebuild.
    COMPETITIONS: {
        RECOMPUTE: "/api/v2/leaderboards/recompute-competitions",
        EXPLORER: "/api/v2/leaderboards/competition/explorer",
        CREATOR: "/api/v2/leaderboards/competition/creator",
        CROWD_FAVORITE: "/api/v2/leaderboards/competition/crowd-favorite",
    },
    // Collab lifecycle sweep (expire stale requests, close finished collabs) — admin.
    COLLABS_LIFECYCLE_SWEEP: "/api/v2/admin/collabs/lifecycle/sweep",
    // Check-in offers: admin edit / disable (PATCH {title, description, discount fields, active, expires_at}).
    OFFERS_ADMIN_BY_ID: (offerId: string) => `/api/v2/offers/admin/${offerId}`,
    // Command chat: a conversation (each message goes with the chat so far) → choose / need /
    // preview / answer → run. Any signed-in user; what each may run depends on role.
    // Owned by src/services/commands.service.ts.
    COMMANDS: {
        UNDERSTAND: "/api/v2/commands/understand",
        RUN: "/api/v2/commands/run",
        HISTORY: "/api/v2/commands/history",
        CATALOG: "/api/v2/commands/catalog",
    },
} as const;
