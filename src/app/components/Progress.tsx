import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import * as api from '../api';
import { Plus, TrendingUp, Scale } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

interface BodyMeasurement {
  id: string;
  userId: string;
  logDate: string;
  weightKg: number;
  chestCm?: number;
  waistCm?: number;
  hipsCm?: number;
  notes?: string;
}

export function Progress() {
  const { user } = useAuth();
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);
  const [weightKg, setWeightKg] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [hipsCm, setHipsCm] = useState('');

  const loadMeasurements = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.getBodyMeasurements();
      const list = Array.isArray(res) ? (res as BodyMeasurement[]) : [];
      const userMeasurements = list
        .filter((m) => String(m.userId) === String(user.id))
        .sort((a, b) => new Date(a.logDate).getTime() - new Date(b.logDate).getTime());
      setMeasurements(userMeasurements);
      setLoadError('');
    } catch (e) {
      console.error('Failed to load measurements', e);
      setLoadError('Не удалось загрузить историю замеров');
    }
  }, [user]);

  useEffect(() => {
    loadMeasurements();
  }, [loadMeasurements]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      await api.addBodyMeasurement({
        logDate,
        weightKg: parseFloat(weightKg),
        chestCm: chestCm ? parseFloat(chestCm) : undefined,
        waistCm: waistCm ? parseFloat(waistCm) : undefined,
        hipsCm: hipsCm ? parseFloat(hipsCm) : undefined,
      });
      await loadMeasurements();
      setLogDate(new Date().toISOString().split('T')[0]);
      setWeightKg('');
      setChestCm('');
      setWaistCm('');
      setHipsCm('');
      setShowAddForm(false);
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Не удалось сохранить замер');
    }
  };

  const chartData = measurements.map((m) => ({
    date: new Date(m.logDate).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }),
    weight: m.weightKg,
  }));

  const latestMeasurement = measurements[measurements.length - 1];
  const firstMeasurement = measurements[0];
  const weightChange =
    latestMeasurement && firstMeasurement
      ? latestMeasurement.weightKg - firstMeasurement.weightKg
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1>Статистика и прогресс</h1>
          <p className="text-muted-foreground mt-1">
            Замеры сохраняются в вашем профиле и доступны при каждом входе
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm(!showAddForm)}
          className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-5 w-5" />
          <span>Добавить замер</span>
        </button>
      </div>

      {loadError && (
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
          {loadError}
        </div>
      )}

      {showAddForm && (
        <div className="bg-card border border-border rounded-xl p-6">
          <h3 className="mb-4">Новый замер</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="block mb-2 text-sm">Дата</label>
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="w-full px-4 py-3 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                />
              </div>
              <div>
                <label className="block mb-2 text-sm">Вес (кг) *</label>
                <input
                  type="number"
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full px-4 py-3 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="75.5"
                  required
                />
              </div>
              <div>
                <label className="block mb-2 text-sm">Грудь (см)</label>
                <input
                  type="number"
                  step="0.1"
                  value={chestCm}
                  onChange={(e) => setChestCm(e.target.value)}
                  className="w-full px-4 py-3 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="95.0"
                />
              </div>
              <div>
                <label className="block mb-2 text-sm">Талия (см)</label>
                <input
                  type="number"
                  step="0.1"
                  value={waistCm}
                  onChange={(e) => setWaistCm(e.target.value)}
                  className="w-full px-4 py-3 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="80.0"
                />
              </div>
              <div>
                <label className="block mb-2 text-sm">Бёдра (см)</label>
                <input
                  type="number"
                  step="0.1"
                  value={hipsCm}
                  onChange={(e) => setHipsCm(e.target.value)}
                  className="w-full px-4 py-3 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="98.0"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button
                type="submit"
                className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
              >
                Сохранить
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-6 py-3 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors"
              >
                Отмена
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Scale className="h-5 w-5 text-primary" />
            </div>
            <span className="text-xs text-muted-foreground">Текущий</span>
          </div>
          <div className="text-3xl font-bold mb-1">
            {latestMeasurement ? latestMeasurement.weightKg.toFixed(1) : '—'}
          </div>
          <div className="text-sm text-muted-foreground">кг</div>
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
              <TrendingUp className="h-5 w-5 text-green-500" />
            </div>
            <span className="text-xs text-muted-foreground">Изменение</span>
          </div>
          <div
            className={`text-3xl font-bold mb-1 ${weightChange > 0 ? 'text-green-500' : weightChange < 0 ? 'text-orange-500' : ''}`}
          >
            {weightChange > 0 ? '+' : ''}
            {weightChange.toFixed(1)}
          </div>
          <div className="text-sm text-muted-foreground">кг</div>
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10">
              <Scale className="h-5 w-5 text-purple-500" />
            </div>
            <span className="text-xs text-muted-foreground">Всего</span>
          </div>
          <div className="text-3xl font-bold mb-1">{measurements.length}</div>
          <div className="text-sm text-muted-foreground">Замеров в истории</div>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-6">
          <h3 className="mb-6">График веса</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" stroke="#888" fontSize={12} />
                <YAxis stroke="#888" fontSize={12} domain={['dataMin - 2', 'dataMax + 2']} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: '0.5rem',
                  }}
                  formatter={(value: number) => [`${value.toFixed(1)} кг`, 'Вес']}
                />
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="#ff6b35"
                  strokeWidth={3}
                  dot={{ fill: '#ff6b35', r: 5 }}
                  activeDot={{ r: 7 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {measurements.length > 0 ? (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="p-6 border-b border-border">
            <h3>История замеров</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-6 py-3 text-left text-sm">Дата</th>
                  <th className="px-6 py-3 text-left text-sm">Вес (кг)</th>
                  <th className="px-6 py-3 text-left text-sm">Грудь (см)</th>
                  <th className="px-6 py-3 text-left text-sm">Талия (см)</th>
                  <th className="px-6 py-3 text-left text-sm">Бёдра (см)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {measurements
                  .slice()
                  .reverse()
                  .map((m) => (
                    <tr key={m.id} className="hover:bg-accent/30 transition-colors">
                      <td className="px-6 py-4">
                        {new Date(m.logDate).toLocaleDateString('ru-RU', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-6 py-4 font-medium">{m.weightKg.toFixed(1)}</td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {m.chestCm != null ? m.chestCm.toFixed(1) : '—'}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {m.waistCm != null ? m.waistCm.toFixed(1) : '—'}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {m.hipsCm != null ? m.hipsCm.toFixed(1) : '—'}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="text-center py-16 bg-card border border-border rounded-xl">
          <div className="flex justify-center mb-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-muted">
              <Scale className="h-10 w-10 text-muted-foreground" />
            </div>
          </div>
          <h3 className="mb-2">Нет данных о замерах</h3>
          <p className="text-muted-foreground mb-6">Добавьте первый замер — он сохранится в базе данных</p>
          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-5 w-5" />
            <span>Добавить замер</span>
          </button>
        </div>
      )}
    </div>
  );
}
