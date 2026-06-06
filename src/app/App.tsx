import { BrowserRouter, Routes, Route, Navigate } from 'react-router';
import { AuthProvider, useAuth } from './components/AuthContext';
import { Layout } from './components/Layout';
import { LandingPage } from './components/LandingPage';
import { Login } from './components/Login';
import { Onboarding } from './components/Onboarding';
import { Dashboard } from './components/Dashboard';
import { WorkoutTemplates } from './components/WorkoutTemplates';
import { NewWorkout } from './components/NewWorkout';
import { CreateWorkoutTemplate } from './components/CreateWorkoutTemplate';
import { WorkoutSession } from './components/WorkoutSession';
import { WorkoutHistory } from './components/WorkoutHistory';
import { Exercises } from './components/Exercises';
import { ExerciseDetail } from './components/ExerciseDetail';
import { Progress } from './components/Progress';
import { Profile } from './components/Profile';
import { AdminPanel } from './components/AdminPanel';

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { user, isLoading, isAdmin } = useAuth();

  if (isLoading) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Layout adminLayout={adminOnly}>{children}</Layout>;
}

function AppRoutes() {
  const { user, isLoading } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/login"
        element={
          isLoading ? null : user ? (
            <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />
          ) : (
            <Login />
          )
        }
      />
      <Route path="/onboarding" element={user ? <Onboarding /> : <Navigate to="/login" replace />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/workouts"
        element={
          <ProtectedRoute>
            <WorkoutTemplates />
          </ProtectedRoute>
        }
      />

      <Route
        path="/workouts/new"
        element={
          <ProtectedRoute>
            <NewWorkout />
          </ProtectedRoute>
        }
      />

      <Route
        path="/workouts/template/new"
        element={
          <ProtectedRoute>
            <CreateWorkoutTemplate />
          </ProtectedRoute>
        }
      />

      <Route
        path="/workouts/template/:id"
        element={
          <ProtectedRoute>
            <CreateWorkoutTemplate />
          </ProtectedRoute>
        }
      />

      <Route
        path="/workouts/session/:id"
        element={
          <ProtectedRoute>
            <WorkoutSession />
          </ProtectedRoute>
        }
      />

      <Route
        path="/workouts/history"
        element={
          <ProtectedRoute>
            <WorkoutHistory />
          </ProtectedRoute>
        }
      />

      <Route path="/exercises" element={<Layout><Exercises /></Layout>} />
      <Route path="/exercises/:id" element={<Layout><ExerciseDetail /></Layout>} />

      <Route
        path="/admin"
        element={
          <ProtectedRoute adminOnly>
            <AdminPanel />
          </ProtectedRoute>
        }
      />

      <Route
        path="/progress"
        element={
          <ProtectedRoute>
            <Progress />
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}