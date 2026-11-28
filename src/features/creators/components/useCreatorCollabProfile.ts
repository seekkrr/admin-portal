import { useQuery } from "@tanstack/react-query";
import { userDetailApi } from "@/services/admin-detail.service";
import type { CollabCreatorProfile } from "@/types";

/**
 * What a creator filled in on the app's "Know Your Creator" form — bio, niches,
 * travel styles, languages, portfolio, the follower counts they typed in, the
 * 18+ confirmation.
 *
 * Approving an application only flips its status; none of the form is copied
 * onto the creator document. So this reads it from where it has always lived,
 * `collab_profiles`, through the admin user overview — the same record
 * `GET /creator-applications/{id}` hands the Creator applications screen as
 * `creator_profile` while the application is still pending. One source, so the
 * two screens cannot drift apart.
 *
 * Null when there is no form to read: a creator an admin promoted directly, and
 * a website applicant, never filled one in. Also null for staff whose role can
 * open Creators but not the admin user overview (that route is admin-only,
 * while the Creators list also admits moderator and finance) — the query just
 * fails and callers render nothing.
 */
export function useCreatorCollabProfile(userId: string | null | undefined): CollabCreatorProfile | null {
    const { data } = useQuery({
        // Its own key: useUserDetail caches a different shape under ["user-detail", id].
        queryKey: ["creator-collab-profile", userId],
        queryFn: () => userDetailApi.overview(userId ?? ""),
        enabled: !!userId,
        retry: false,
        staleTime: 30_000,
    });
    return data?.creator?.collab_profile ?? null;
}
