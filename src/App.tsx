import {
  createBrowserRouter,
  Navigate,
  Outlet,
  RouterProvider,
} from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { SessionLeaveGuard } from "./components/SessionLeaveGuard";
import { CosmeticsPage } from "./pages/CosmeticsPage";
import { BillingPage } from "./pages/BillingPage";
import { CreateRoomPage } from "./pages/CreateRoomPage";
import { JoinRoomPage } from "./pages/JoinRoomPage";
import { LandingPage } from "./pages/LandingPage";
import { LeaderboardPage } from "./pages/LeaderboardPage";
import { LobbyPage } from "./pages/LobbyPage";
import { ProfilePage } from "./pages/ProfilePage";
import { ResultsPage } from "./pages/ResultsPage";
import { SetupPage } from "./pages/SetupPage";
import { ShopPage } from "./pages/ShopPage";
import { UploadsPage } from "./pages/UploadsPage";
import { WatchMatchPage } from "./pages/WatchMatchPage";

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { element: <LandingPage />, path: "/" },
      { element: <CreateRoomPage />, path: "/create" },
      { element: <JoinRoomPage />, path: "/join" },
      { element: <LobbyPage />, path: "/room/:sessionId" },
      { element: <ShopPage />, path: "/shop/:sessionId" },
      { element: <SetupPage />, path: "/setup/:sessionId" },
      { element: <WatchMatchPage />, path: "/watch/:matchId" },
      { element: <ResultsPage />, path: "/results/:sessionId" },
      { element: <CosmeticsPage />, path: "/cosmetics" },
      { element: <ProfilePage />, path: "/profile" },
      { element: <LeaderboardPage />, path: "/leaderboard" },
      { element: <BillingPage />, path: "/billing" },
      { element: <UploadsPage />, path: "/uploads" },
      { element: <Navigate replace to="/" />, path: "*" },
    ],
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

function RootLayout() {
  return (
    <AppShell>
      <SessionLeaveGuard />
      <Outlet />
    </AppShell>
  );
}

export default App;
