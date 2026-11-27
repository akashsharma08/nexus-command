import { MainLayout } from "./components/layout/MainLayout.tsx";
import { Dashboard } from "./pages/Dashboard.tsx";

export default function App() {
  return (
    <MainLayout>
      <Dashboard />
    </MainLayout>
  );
}
