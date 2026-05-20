import type { AuthConfig } from "convex/server";

export default {
  providers: [
    {
      // Clerk issuer for VITE_CLERK_PUBLISHABLE_KEY.
      domain: "https://touched-parrot-44.clerk.accounts.dev",
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
