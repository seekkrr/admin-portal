import { useQuery } from "@tanstack/react-query";
import { placeDetailApi } from "@/services/admin-detail.service";

export interface MarkerBusinessRef {
    id: string;
    name: string | null;
}

/**
 * The business that runs a place: `known` when the server sent it with the
 * place. An older server doesn't, so this then reads the place's collabs card
 * (which names its business) and falls back to its public experiences.
 */
export function useMarkerBusiness(markerId: string, known?: MarkerBusinessRef | null) {
    const lookUp = known === undefined;
    const collabs = useQuery({
        queryKey: ["marker-collabs", markerId],
        queryFn: () => placeDetailApi.collabs(markerId),
        enabled: lookUp,
        staleTime: 60_000,
        retry: false,
    });
    const experiences = useQuery({
        queryKey: ["marker-experiences", markerId],
        queryFn: () => placeDetailApi.experiences(markerId),
        enabled: lookUp,
        staleTime: 60_000,
        retry: false,
    });
    const fromCollabs = collabs.data?.business ? { id: collabs.data.business.id, name: collabs.data.business.name } : null;
    const card = experiences.data?.find((e) => e.business?.id);
    const fromExperiences = card?.business?.id ? { id: card.business.id, name: card.business.name } : null;
    return {
        business: (lookUp ? (fromCollabs ?? fromExperiences) : known) as MarkerBusinessRef | null,
        collabs,
        experiences,
        isLoading: collabs.isLoading || experiences.isLoading,
    };
}
