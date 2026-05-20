import { ClerkProvider } from "@clerk/react";
import { ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { ConvexClerkProvider } from "./ConvexClerkProvider.tsx";
import { MissingEnv } from "./MissingEnv.tsx";
import "./index.css";

const convexUrl = import.meta.env.VITE_CONVEX_URL;
const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const convexClient =
  convexUrl === undefined ? undefined : new ConvexReactClient(convexUrl);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {convexClient === undefined || clerkPublishableKey === undefined ? (
      <MissingEnv />
    ) : (
      <ClerkProvider publishableKey={clerkPublishableKey}>
        <ConvexClerkProvider client={convexClient}>
          <App />
        </ConvexClerkProvider>
      </ClerkProvider>
    )}
  </StrictMode>,
);
