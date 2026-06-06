import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from './AuthContext';
import * as api from '../api';
import { Target, TrendingDown, TrendingUp, Zap } from 'lucide-react';
import { Footer } from './Footer';

export function Onboarding() {
  const navigate = useNavigate();
  const { updateProfile, updateGoal } = useAuth();
  const [step, setStep] = useState(1);

  // Profile data
  const [birthDate, setBirthDate] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [weightKg, setWeightKg] = useState('');

  // Goal data
  const [goalType, setGoalType] = useState<'weight_loss' | 'muscle_gain' | 'strength'>('muscle_gain');
  const [targetWeightKg, setTargetWeightKg] = useState('');
  const [targetCaloriesPerDay, setTargetCaloriesPerDay] = useState('');
  const [targetDate, setTargetDate] = useState('');

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile({
        birthDate,
        heightCm: parseInt(heightCm, 10),
        gender,
      });
      try {
        await api.addBodyMeasurement({
          logDate: new Date().toISOString().split('T')[0],
          weightKg: parseFloat(weightKg),
        });
      } catch {
        // ignore measurement errors for onboarding
      }
      setStep(2);
    } catch {
      alert('Не удалось сохранить профиль');
    }
  };

  const handleGoalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateGoal({
        goalType,
        targetWeightKg: targetWeightKg ? parseFloat(targetWeightKg) : undefined,
        targetCaloriesPerDay: targetCaloriesPerDay ? parseInt(targetCaloriesPerDay, 10) : undefined,
        targetDate: targetDate || undefined,
      });
      navigate('/dashboard');
    } catch {
      alert('Не удалось сохранить цель');
    }
  };

  const goalTypes = [
    {
      id: 'weight_loss',
      name: 'Похудение',
      description: 'Снижение веса и процента жира',
      icon: TrendingDown,
      color: 'text-orange-500',
      bg: 'bg-orange-500/10',
    },
    {
      id: 'muscle_gain',
      name: 'Набор массы',
      description: 'Увеличение мышечной массы',
      icon: TrendingUp,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      id: 'strength',
      name: 'Сила',
      description: 'Развитие силовых показателей',
      icon: Zap,
      color: 'text-red-500',
      bg: 'bg-red-500/10',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/20 px-4 py-8">
        <div className="w-full max-w-2xl">
          <div className="bg-card rounded-2xl shadow-xl border border-border p-6 sm:p-8">
            {/* Progress */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">Шаг {step} из 2</span>
                <span className="text-sm text-muted-foreground">{step === 1 ? 'Профиль' : 'Цели'}</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${(step / 2) * 100}%` }}
                />
              </div>
            </div>

            {step === 1 ? (
              <>
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                    <Target className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h2>Настройка профиля</h2>
                    <p className="text-sm text-muted-foreground">Расскажите о себе</p>
                  </div>
                </div>

                <form onSubmit={handleProfileSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block mb-2 text-sm">Дата рождения</label>
                      <input
                        type="date"
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        className="w-full px-4 py-3 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        required
                      />
                    </div>

                    <div>
                      <label className="block mb-2 text-sm">Рост (см)</label>
                      <input
                        type="number"
                        value={heightCm}
                        onChange={(e) => setHeightCm(e.target.value)}
                        className="w-full px-4 py-3 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        placeholder="175"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block mb-3 text-sm">Пол</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setGender('male')}
                        className={`p-4 border rounded-lg transition-all ${gender === 'male'
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-border hover:border-primary/50'
                          }`}
                      >
                        Мужской
                      </button>
                      <button
                        type="button"
                        onClick={() => setGender('female')}
                        className={`p-4 border rounded-lg transition-all ${gender === 'female'
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-border hover:border-primary/50'
                          }`}
                      >
                        Женский
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block mb-2 text-sm">Текущий вес (кг)</label>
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

                  <button
                    type="submit"
                    className="w-full py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
                  >
                    Далее
                  </button>
                </form>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                    <Target className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h2>Ваши цели</h2>
                    <p className="text-sm text-muted-foreground">Чего хотите достичь?</p>
                  </div>
                </div>

                <form onSubmit={handleGoalSubmit} className="space-y-6">
                  <div>
                    <label className="block mb-3 text-sm">Тип цели</label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {goalTypes.map((type) => {
                        const Icon = type.icon;
                        return (
                          <button
                            key={type.id}
                            type="button"
                            onClick={() => setGoalType(type.id as typeof goalType)}
                            className={`p-4 border rounded-lg transition-all text-left ${goalType === type.id
                                ? 'border-primary bg-primary/5'
                                : 'border-border hover:border-primary/50'
                              }`}
                          >
                            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${type.bg} mb-2`}>
                              <Icon className={`h-5 w-5 ${type.color}`} />
                            </div>
                            <div className="text-sm font-medium">{type.name}</div>
                            <div className="text-xs text-muted-foreground mt-1">{type.description}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block mb-2 text-sm">Целевой вес (кг)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={targetWeightKg}
                        onChange={(e) => setTargetWeightKg(e.target.value)}
                        className="w-full px-4 py-3 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        placeholder="80.0"
                      />
                    </div>

                    <div>
                      <label className="block mb-2 text-sm">Целевая дата</label>
                      <input
                        type="date"
                        value={targetDate}
                        onChange={(e) => setTargetDate(e.target.value)}
                        className="w-full px-4 py-3 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block mb-2 text-sm">Целевая калорийность (ккал/день)</label>
                    <input
                      type="number"
                      value={targetCaloriesPerDay}
                      onChange={(e) => setTargetCaloriesPerDay(e.target.value)}
                      className="w-full px-4 py-3 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="2500"
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="flex-1 py-3 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors"
                    >
                      Назад
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
                    >
                      Завершить
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
