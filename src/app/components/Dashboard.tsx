import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from './AuthContext';
import * as api from '../api';
import { Plus, Dumbbell, TrendingUp, Calendar, Target, Smile } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface WorkoutSession {
  id: string;
  userId: string;
  templateId?: string;
  templateName: string;
  startedAt: string;
  durationMin?: number;
  mood?: number;
  notes?: string;
}

interface BodyMeasurement {
  id: string;
  userId: string;
  logDate: string;
  weightKg: number;
}

export function Dashboard() {
  const { user, goal } = useAuth();
  const [lastWorkout, setLastWorkout] = useState<WorkoutSession | null>(null);
  const [weightData, setWeightData] = useState<{ date: string; weight: number }[]>([]);
  const [stats, setStats] = useState({
    totalWorkouts: 0,
    thisWeek: 0,
    currentWeight: 0,
    goalProgress: 0,
  });

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const sessionsData = await api.getWorkoutSessions();
        const sessions = Array.isArray(sessionsData) ? (sessionsData as WorkoutSession[]) : [];
        const completedSessions = sessions
          .filter((w) => !!w.completedAt)
          .sort((a, b) => new Date(b.completedAt!).getTime() - new Date(a.completedAt!).getTime());

        let lastWorkoutSession = completedSessions[0] || null;
        if (!lastWorkoutSession && sessions.length > 0) {
          lastWorkoutSession = sessions
            .slice()
            .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())[0];
        }

        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        const thisWeekWorkouts = sessions.filter((w: WorkoutSession) => {
          const date = new Date(w.startedAt);
          return date >= weekAgo && !!w.completedAt;
        });

        const res = await api.getBodyMeasurements();
        const measurements = Array.isArray(res) ? (res as BodyMeasurement[]) : [];
        measurements.sort((a, b) => new Date(a.logDate).getTime() - new Date(b.logDate).getTime());

        const chartData = measurements.slice(-7).map((m) => ({
          date: new Date(m.logDate).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }),
          weight: m.weightKg,
        }));

        const currentWeight = measurements.length > 0 ? measurements[measurements.length - 1].weightKg : 0;
        const initialWeight = measurements.length > 0 ? measurements[0].weightKg : 0;
        const goalProgress =
          goal?.targetWeightKg != null && measurements.length > 0 && initialWeight !== goal.targetWeightKg
            ? Math.abs((currentWeight - initialWeight) / (goal.targetWeightKg - initialWeight)) * 100
            : 0;

        setLastWorkout(lastWorkoutSession);
        setWeightData(chartData);
        setStats({
          totalWorkouts: sessions.length,
          thisWeek: thisWeekWorkouts.length,
          currentWeight,
          goalProgress: Math.min(goalProgress, 100),
        });
      } catch (e) {
        console.error('Failed to load dashboard data', e);
      }
    })();
  }, [user, goal]);

  const getMoodEmoji = (mood?: number) => {
    if (!mood) return '😐';
    if (mood >= 4) return '😄';
    if (mood >= 3) return '🙂';
    if (mood >= 2) return '😐';
    return '😕';
  };

  const getGoalTypeText = (type?: string) => {
    switch (type) {
      case 'weight_loss':
        return 'Похудение';
      case 'muscle_gain':
        return 'Набор массы';
      case 'strength':
        return 'Развитие силы';
      default:
        return 'Цель не установлена';
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-accent rounded-2xl p-6 sm:p-8">
        <h1 className="mb-2">Привет, {user?.username}! 👋</h1>
        <p className="text-muted-foreground">
          Готовы к новым достижениям? Продолжайте тренироваться и отслеживайте свой прогресс.
        </p>
        <Link
          to="/workouts/new"
          className="inline-flex items-center gap-2 mt-4 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-5 w-5" />
          <span>Начать тренировку</span>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Dumbbell className="h-5 w-5 text-primary" />
            </div>
            <span className="text-xs text-muted-foreground">Всего</span>
          </div>
          <div className="text-3xl font-bold mb-1">{stats.totalWorkouts}</div>
          <div className="text-sm text-muted-foreground">Тренировок</div>
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/10">
              <Calendar className="h-5 w-5 text-orange-500" />
            </div>
            <span className="text-xs text-muted-foreground">За неделю</span>
          </div>
          <div className="text-3xl font-bold mb-1">{stats.thisWeek}</div>
          <div className="text-sm text-muted-foreground">Тренировок</div>
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
              <TrendingUp className="h-5 w-5 text-green-500" />
            </div>
            <span className="text-xs text-muted-foreground">Текущий</span>
          </div>
          <div className="text-3xl font-bold mb-1">{stats.currentWeight.toFixed(1)}</div>
          <div className="text-sm text-muted-foreground">кг</div>
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10">
              <Target className="h-5 w-5 text-purple-500" />
            </div>
            <span className="text-xs text-muted-foreground">Прогресс</span>
          </div>
          <div className="text-3xl font-bold mb-1">{stats.goalProgress.toFixed(0)}%</div>
          <div className="text-sm text-muted-foreground">К цели</div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Last Workout */}
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h3>Последняя тренировка</h3>
            <Link to="/workouts/history" className="text-sm text-primary hover:underline">
              История
            </Link>
          </div>

          {lastWorkout ? (
            <div className="space-y-4">
              <div className="flex items-start gap-4 p-4 bg-accent/50 rounded-lg">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 flex-shrink-0">
                  <Dumbbell className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="mb-1">{lastWorkout.templateName}</h4>
                  <p className="text-sm text-muted-foreground">
                    {new Date(lastWorkout.startedAt).toLocaleDateString('ru-RU', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                  <div className="flex items-center gap-4 mt-3 flex-wrap">
                    {lastWorkout.durationMin && (
                      <div className="text-sm">
                        <span className="text-muted-foreground">Длительность:</span>{' '}
                        <span className="font-medium">{lastWorkout.durationMin} мин</span>
                      </div>
                    )}
                    {lastWorkout.mood && (
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground">Настроение:</span>
                        <span className="text-lg">{getMoodEmoji(lastWorkout.mood)}</span>
                      </div>
                    )}
                  </div>
                  {lastWorkout.notes && (
                    <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{lastWorkout.notes}</p>
                  )}
                </div>
              </div>

              <Link
                to={`/workouts/session/${lastWorkout.id}`}
                className="block w-full py-3 text-center border border-border rounded-lg hover:bg-accent transition-colors"
              >
                Посмотреть детали
              </Link>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="flex justify-center mb-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
                  <Dumbbell className="h-8 w-8 text-muted-foreground" />
                </div>
              </div>
              <p className="text-muted-foreground mb-4">Пока нет тренировок</p>
              <Link
                to="/workouts/new"
                className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
              >
                <Plus className="h-5 w-5" />
                <span>Начать первую тренировку</span>
              </Link>
            </div>
          )}
        </div>

        {/* Goal Progress */}
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h3>Ваша цель</h3>
            <Link to="/profile" className="text-sm text-primary hover:underline">
              Изменить
            </Link>
          </div>

          {goal?.goalType ? (
            <div className="space-y-6">
              <div className="text-center p-4 bg-accent/50 rounded-lg">
                <div className="text-lg font-medium mb-1">{getGoalTypeText(goal.goalType)}</div>
                {goal.targetWeightKg && (
                  <div className="text-3xl font-bold text-primary mb-1">{goal.targetWeightKg} кг</div>
                )}
                {goal.targetDate && (
                  <div className="text-sm text-muted-foreground">
                    до {new Date(goal.targetDate).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
                  </div>
                )}
              </div>

              {goal.targetWeightKg && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">Прогресс</span>
                    <span className="text-sm font-medium">{stats.goalProgress.toFixed(0)}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary to-orange-500 transition-all duration-500"
                      style={{ width: `${Math.min(stats.goalProgress, 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
                    <span>{stats.currentWeight.toFixed(1)} кг</span>
                    <span>{goal.targetWeightKg} кг</span>
                  </div>
                </div>
              )}

              {goal.targetCaloriesPerDay && (
                <div className="p-3 bg-accent/30 rounded-lg">
                  <div className="text-sm text-muted-foreground">Целевая калорийность</div>
                  <div className="text-xl font-bold">{goal.targetCaloriesPerDay} ккал/день</div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="flex justify-center mb-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
                  <Target className="h-6 w-6 text-muted-foreground" />
                </div>
              </div>
              <p className="text-sm text-muted-foreground mb-4">Цель не установлена</p>
              <Link
                to="/profile"
                className="inline-block px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm"
              >
                Установить цель
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Weight Chart */}
      {weightData.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h3>Динамика веса</h3>
            <Link to="/progress" className="text-sm text-primary hover:underline">
              Подробнее
            </Link>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weightData}>
                <XAxis dataKey="date" stroke="#888" fontSize={12} />
                <YAxis stroke="#888" fontSize={12} domain={['dataMin - 1', 'dataMax + 1']} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: '0.5rem',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="#ff6b35"
                  strokeWidth={3}
                  dot={{ fill: '#ff6b35', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/workouts/new"
          className="flex flex-col items-center gap-3 p-6 bg-card border border-border rounded-xl hover:border-primary transition-colors"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Plus className="h-6 w-6 text-primary" />
          </div>
          <span className="text-sm font-medium text-center">Новая тренировка</span>
        </Link>

        <Link
          to="/progress"
          className="flex flex-col items-center gap-3 p-6 bg-card border border-border rounded-xl hover:border-primary transition-colors"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-500/10">
            <TrendingUp className="h-6 w-6 text-green-500" />
          </div>
          <span className="text-sm font-medium text-center">Добавить замер</span>
        </Link>

        <Link
          to="/exercises"
          className="flex flex-col items-center gap-3 p-6 bg-card border border-border rounded-xl hover:border-primary transition-colors"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500/10">
            <Dumbbell className="h-6 w-6 text-orange-500" />
          </div>
          <span className="text-sm font-medium text-center">Упражнения</span>
        </Link>

        <Link
          to="/workouts"
          className="flex flex-col items-center gap-3 p-6 bg-card border border-border rounded-xl hover:border-primary transition-colors"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/10">
            <Calendar className="h-6 w-6 text-purple-500" />
          </div>
          <span className="text-sm font-medium text-center">Мои программы</span>
        </Link>
      </div>
    </div>
  );
}
