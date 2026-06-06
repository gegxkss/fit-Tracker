import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import * as api from '../api';

interface User {
  id: string;
  email: string;
  username: string;
  role?: 'admin' | 'user';
  birthDate?: string;
  heightCm?: number;
  gender?: 'male' | 'female';
}

export interface Goal {
  id: string;
  userId: string;
  goalType: 'weight_loss' | 'muscle_gain' | 'strength';
  targetWeightKg?: number;
  targetCaloriesPerDay?: number;
  targetDate?: string;
}

interface AuthContextType {
  user: User | null;
  goal: Goal | null;
  isLoading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, username: string, password: string) => Promise<void>;
  logout: () => void;
  updateProfile: (data: Partial<User>) => Promise<void>;
  updateGoal: (data: Partial<Goal>) => Promise<void>;
  refreshGoal: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function normalizeUser(raw: unknown): User | null {
  if (!raw || typeof raw !== 'object') return null;
  const u = raw as Record<string, unknown>;
  if (u.id == null) return null;
  return {
    id: String(u.id),
    email: String(u.email ?? ''),
    username: String(u.username ?? ''),
    role: (u.role === 'admin' ? 'admin' : 'user') as User['role'],
    birthDate: u.birthDate ? String(u.birthDate) : undefined,
    heightCm: u.heightCm != null ? Number(u.heightCm) : undefined,
    gender: u.gender as User['gender'] | undefined,
  };
}

export function normalizeGoal(raw: unknown): Goal | null {
  if (!raw || typeof raw !== 'object') return null;
  const g = raw as Record<string, unknown>;
  if (!g.goalType) return null;
  return {
    id: g.id != null ? String(g.id) : '',
    userId: g.userId != null ? String(g.userId) : '',
    goalType: g.goalType as Goal['goalType'],
    targetWeightKg: g.targetWeightKg != null ? Number(g.targetWeightKg) : undefined,
    targetCaloriesPerDay:
      g.targetCaloriesPerDay != null ? Number(g.targetCaloriesPerDay) : undefined,
    targetDate: g.targetDate ? String(g.targetDate) : undefined,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshGoal = async () => {
    try {
      const g = await api.getGoal();
      setGoal(normalizeGoal(g));
    } catch {
      setGoal(null);
    }
  };

  useEffect(() => {
    const stored = localStorage.getItem('currentUser');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        const normalized = normalizeUser(parsed);
        if (normalized) setUser(normalized);
      } catch {
        localStorage.removeItem('currentUser');
      }
    }

    (async () => {
      try {
        const me = await api.getCurrentUser();
        const normalizedUser = normalizeUser(me);
        if (normalizedUser) {
          setUser(normalizedUser);
          localStorage.setItem('currentUser', JSON.stringify(me));
          await refreshGoal();
        }
      } catch {
        localStorage.removeItem('currentUser');
        setUser(null);
        setGoal(null);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const resp = await api.login(email, password);
    if (!resp) throw new Error('Server error');
    const normalizedUser = normalizeUser(resp);
    if (!normalizedUser) throw new Error('Server error');
    setUser(normalizedUser);
    localStorage.setItem('currentUser', JSON.stringify(resp));
    await refreshGoal();
  };

  const register = async (email: string, username: string, password: string) => {
    const resp = await api.register(email, username, password);
    if (!resp) throw new Error('Server error');
    const normalizedUser = normalizeUser(resp);
    if (!normalizedUser) throw new Error('Server error');
    setUser(normalizedUser);
    localStorage.setItem('currentUser', JSON.stringify(resp));
    setGoal(null);
  };

  const logout = () => {
    setUser(null);
    setGoal(null);
    localStorage.removeItem('currentUser');
  };

  const updateProfile = async (data: Partial<User>) => {
    if (!user) return;
    const updated = await api.updateProfile(data as Parameters<typeof api.updateProfile>[0]);
    const normalizedUser = normalizeUser(updated);
    if (normalizedUser) {
      setUser(normalizedUser);
      localStorage.setItem('currentUser', JSON.stringify(updated));
    }
  };

  const updateGoal = async (data: Partial<Goal>) => {
    if (!user) return;
    const saved = await api.saveGoal({
      goalType: data.goalType!,
      targetWeightKg: data.targetWeightKg,
      targetCaloriesPerDay: data.targetCaloriesPerDay,
      targetDate: data.targetDate,
    });
    setGoal(normalizeGoal(saved));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        goal,
        isLoading,
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        updateProfile,
        updateGoal,
        refreshGoal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
