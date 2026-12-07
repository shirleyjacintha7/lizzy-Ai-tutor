import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './auth';
import Layout from './components/Layout';
import { Loading } from './components/ui';
import Landing from './pages/Landing';
import { Login, Signup, Verify, Forgot, Reset } from './pages/Auth';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import Materials from './pages/Materials';
import Roadmap from './pages/Roadmap';
import Tutor from './pages/Tutor';
import { Tests, TakeTest } from './pages/Tests';
import Planner from './pages/Planner';
import Profile from './pages/Profile';
import Records from './pages/Records';

function Guard({ children }) {
  const { user, loading } = useAuth(); const loc = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.onboarded && loc.pathname !== '/app/onboarding') return <Navigate to="/app/onboarding" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} /><Route path="/signup" element={<Signup />} />
      <Route path="/verify/:token" element={<Verify />} /><Route path="/forgot" element={<Forgot />} /><Route path="/reset/:token" element={<Reset />} />
      <Route path="/app" element={<Guard><Layout /></Guard>}>
        <Route index element={<Dashboard />} />
        <Route path="onboarding" element={<Onboarding />} />
        <Route path="materials" element={<Materials />} />
        <Route path="roadmap" element={<Roadmap />} />
        <Route path="tutor" element={<Tutor />} /><Route path="tutor/:topicId" element={<Tutor />} />
        <Route path="tests" element={<Tests />} /><Route path="tests/:id" element={<TakeTest />} />
        <Route path="planner" element={<Planner />} />
        <Route path="records" element={<Records />} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
