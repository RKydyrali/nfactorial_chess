import { useAuth } from "@clerk/react";
import { ConvexProviderWithAuth, type ConvexReactClient } from "convex/react";
import { useCallback, useMemo, type ReactNode } from "react";

export function ConvexClerkProvider({
  children,
  client,
}: {
  children: ReactNode;
  client: ConvexReactClient;
}) {
  return (
    <ConvexProviderWithAuth client={client} useAuth={useClerkConvexAuth}>
      {children}
    </ConvexProviderWithAuth>
  );
}

function useClerkConvexAuth() {
  const { getToken, isLoaded, isSignedIn } = useAuth();

  const fetchAccessToken = useCallback(
    async ({ forceRefreshToken }: { forceRefreshToken: boolean }) => {
      try {
        return await getToken({
          skipCache: forceRefreshToken,
          template: "convex",
        });
      } catch (error) {
        console.error("Failed to fetch Clerk JWT template 'convex'.", error);
        return null;
      }
    },
    [getToken],
  );

  return useMemo(
    () => ({
      fetchAccessToken,
      isAuthenticated: isSignedIn ?? false,
      isLoading: !isLoaded,
    }),
    [fetchAccessToken, isLoaded, isSignedIn],
  );
}
