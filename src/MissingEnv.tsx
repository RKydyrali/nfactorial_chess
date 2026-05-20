export function MissingEnv() {
  return (
    <main className="app-shell">
      <h1>Chess Royale Playoff</h1>
      <p>
        Set <code>VITE_CONVEX_URL</code> and{" "}
        <code>VITE_CLERK_PUBLISHABLE_KEY</code> to run the prototype client.
      </p>
    </main>
  );
}
