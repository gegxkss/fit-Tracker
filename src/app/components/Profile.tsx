import { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { User as UserIcon, Target, TrendingUp, TrendingDown, Zap } from 'lucide-react';

const formatDateForInput = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export function Profile() {
  const { user, goal, updateProfile, updateGoal } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'goal'>('profile');

  const [birthDate, setBirthDate] = useState(formatDateForInput(user?.birthDate));
  const [heightCm, setHeightCm] = useState(user?.heightCm?.toString() || '');
  const [gender, setGender] = useState<'male' | 'female'>(user?.gender || 'male');


  const [goalType, setGoalType] = useState<'weight_loss' | 'muscle_gain' | 'strength'>(
    goal?.goalType || 'muscle_gain'
  );
  const [targetWeightKg, setTargetWeightKg] = useState(goal?.targetWeightKg?.toString() || '');
  const [targetCaloriesPerDay, setTargetCaloriesPerDay] = useState(
    goal?.targetCaloriesPerDay?.toString() || ''
  );
  const [targetDate, setTargetDate] = useState(goal?.targetDate || '');

  useEffect(() => {
    if (!user) return;
    setBirthDate(formatDateForInput(user.birthDate));
    setHeightCm(user.heightCm?.toString() || '');
    setGender(user.gender || 'male');
  }, [user]);

  useEffect(() => {
    if (goal) {
      setGoalType(goal.goalType);
      setTargetWeightKg(goal.targetWeightKg?.toString() || '');
      setTargetCaloriesPerDay(goal.targetCaloriesPerDay?.toString() || '');
      setTargetDate(formatDateForInput(goal.targetDate));
    } else {
      setGoalType('muscle_gain');
      setTargetWeightKg('');
      setTargetCaloriesPerDay('');
      setTargetDate('');
    }
  }, [goal]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile({
        birthDate,
        heightCm: heightCm ? parseInt(heightCm) : undefined,
        gender,
      });
      alert('Профиль обновлен!');
    } catch (error) {
      console.error('Ошибка обновления профиля', error);
      alert('Не удалось сохранить профиль');
    }
  };

  const handleGoalSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateGoal({
        goalType,
        targetWeightKg: targetWeightKg ? parseFloat(targetWeightKg) : undefined,
        targetCaloriesPerDay: targetCaloriesPerDay ? parseInt(targetCaloriesPerDay) : undefined,
        targetDate: targetDate || undefined,
      });
      alert('Цель обновлена!');
    } catch (error) {
      console.error('Ошибка сохранения цели', error);
      alert('Не удалось сохранить цель');
    }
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
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1>Профиль</h1>
        <p className="text-muted-foreground mt-1">Управление личными данными и целями</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border">
        <button
          onClick={() => setActiveTab('profile')}
          className={`px-6 py-3 font-medium border-b-2 transition-colors ${activeTab === 'profile'
            ? 'border-primary text-primary'
            : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
        >
          Личные данные
        </button>
        <button
          onClick={() => setActiveTab('goal')}
          className={`px-6 py-3 font-medium border-b-2 transition-colors ${activeTab === 'goal'
            ? 'border-primary text-primary'
            : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
        >
          Цели
        </button>
      </div>

      {/* Content */}
      {activeTab === 'profile' ? (
        <div className="space-y-6">
          {goal?.goalType && (
            <div className="bg-card border border-border rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  Текущая цель
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('goal')}
                  className="text-sm text-primary hover:underline"
                >
                  Изменить
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 bg-accent/50 rounded-lg">
                  <div className="text-sm text-muted-foreground mb-1">Тип</div>
                  <div className="font-medium">{getGoalTypeText(goal.goalType)}</div>
                </div>
                {goal.targetWeightKg != null && (
                  <div className="p-4 bg-accent/50 rounded-lg">
                    <div className="text-sm text-muted-foreground mb-1">Целевой вес</div>
                    <div className="font-medium text-primary">{goal.targetWeightKg} кг</div>
                  </div>
                )}
                {goal.targetDate && (
                  <div className="p-4 bg-accent/50 rounded-lg">
                    <div className="text-sm text-muted-foreground mb-1">Срок</div>
                    <div className="font-medium">
                      {new Date(goal.targetDate).toLocaleDateString('ru-RU', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </div>
                  </div>
                )}
                {goal.targetCaloriesPerDay != null && (
                  <div className="p-4 bg-accent/50 rounded-lg sm:col-span-3">
                    <div className="text-sm text-muted-foreground mb-1">Калорийность</div>
                    <div className="font-medium">{goal.targetCaloriesPerDay} ккал/день</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {!goal?.goalType && (
            <div className="bg-card border border-dashed border-primary/30 rounded-xl p-6 text-center">
              <Target className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground mb-4">Цель ещё не установлена</p>
              <button
                type="button"
                onClick={() => setActiveTab('goal')}
                className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm"
              >
                Поставить цель
              </button>
            </div>
          )}

        <div className="bg-card border border-border rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-4 mb-8">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10">
              <UserIcon className="h-10 w-10 text-primary" />
            </div>
            <div>
              <h2>{user?.username}</h2>
              <p className="text-muted-foreground">{user?.email}</p>
            </div>
          </div>

          <form onSubmit={handleProfileSave} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block mb-2 text-sm">Дата рождения</label>
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full px-4 py-3 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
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

            <button
              type="submit"
              className="w-full sm:w-auto px-8 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
            >
              Сохранить изменения
            </button>
          </form>
        </div>
        </div>
      ) : (
        <div className="space-y-6">
          {goal?.goalType && (
            <div className="bg-accent/30 border border-border rounded-xl p-4 text-sm">
              <span className="text-muted-foreground">Сейчас: </span>
              <span className="font-medium">{getGoalTypeText(goal.goalType)}</span>
              {goal.targetWeightKg != null && (
                <span className="text-muted-foreground"> · цель {goal.targetWeightKg} кг</span>
              )}
            </div>
          )}

        <div className="bg-card border border-border rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-4 mb-8">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10">
              <Target className="h-10 w-10 text-primary" />
            </div>
            <div>
              <h2>Ваши цели</h2>
              <p className="text-muted-foreground">Установите или измените цели тренировок</p>
            </div>
          </div>

          <form onSubmit={handleGoalSave} className="space-y-6">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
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

            <button
              type="submit"
              className="w-full sm:w-auto px-8 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
            >
              Сохранить цель
            </button>
          </form>
        </div>
        </div>
      )}
    </div>
  );
}
