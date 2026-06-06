import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from './AuthContext';
import * as api from '../api';
import { Search, Dumbbell, ArrowLeft, Plus, X } from 'lucide-react';
import { Footer } from './Footer';

interface Exercise {
  id: string | number;
  name: string;
  description?: string;
  muscleGroups: string[];
}

const DEFAULT_MUSCLE_GROUPS = [
  'Грудь',
  'Ноги',
  'Спина',
  'Плечи',
  'Бицепс',
  'Трицепс',
  'Пресс',
];

const initialExercises: Exercise[] = [];
export function Exercises() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const showHeader = !user;
  const [exercises, setExercises] = useState<Exercise[]>(initialExercises);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscleGroup, setSelectedMuscleGroup] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newMuscleGroup, setNewMuscleGroup] = useState('');
  const [newMuscleGroups, setNewMuscleGroups] = useState<string[]>([]);
  const [isBodyweight, setIsBodyweight] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const loadExercises = async () => {
    try {
      const list = (await api.getExercises()) as Exercise[];
      setExercises(list);
      setLoadError('');
    } catch (error) {
      console.error('Failed to load exercises', error);
      setLoadError('Не удалось загрузить каталог упражнений. Попробуйте позднее.');
    }
  };

  useEffect(() => {
    (async () => {
      await loadExercises();
      setIsLoading(false);
    })();
  }, []);

  const addMuscleGroupTag = () => {
    const trimmed = newMuscleGroup.trim();
    if (!trimmed || newMuscleGroups.includes(trimmed)) return;
    setNewMuscleGroups([...newMuscleGroups, trimmed]);
    setNewMuscleGroup('');
  };

  const handleCreateExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!newName.trim()) {
      alert('Введите название упражнения');
      return;
    }
    if (newMuscleGroups.length === 0) {
      alert('Добавьте хотя бы одну группу мышц');
      return;
    }
    setIsSaving(true);
    try {
      await api.createExercise({
        name: newName.trim(),
        description: newDescription.trim() || undefined,
        isBodyweight,
        muscleGroups: newMuscleGroups,
      });
      await loadExercises();
      setNewName('');
      setNewDescription('');
      setNewMuscleGroups([]);
      setIsBodyweight(false);
      setShowCreateForm(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Не удалось создать упражнение');
    } finally {
      setIsSaving(false);
    }
  };

  const allMuscleGroups = Array.from(
    new Set(exercises.flatMap((ex) => ex.muscleGroups))
  ).sort();

  const filteredExercises = exercises.filter((ex) => {
    const matchesSearch = ex.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesMuscleGroup = !selectedMuscleGroup || ex.muscleGroups.includes(selectedMuscleGroup);
    return matchesSearch && matchesMuscleGroup;
  });

  const content = (
    <div className="space-y-6">
      {showHeader && (
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Назад на главную</span>
        </Link>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1>Каталог упражнений</h1>
          <p className="text-muted-foreground mt-1">База упражнений с описанием и мышечными группами</p>
        </div>
        {user && (
          <button
            type="button"
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium"
          >
            {showCreateForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showCreateForm ? 'Отмена' : 'Создать упражнение'}
          </button>
        )}
      </div>

      {user && showCreateForm && (
        <form
          onSubmit={handleCreateExercise}
          className="bg-card border border-border rounded-xl p-6 space-y-4"
        >
          <h3 className="font-semibold">Новое упражнение</h3>
          <div>
            <label className="block text-sm font-medium mb-2">Название *</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Например: Жим гантелей сидя"
              className="w-full px-4 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Описание</label>
            <textarea
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              rows={2}
              placeholder="Краткое описание техники..."
              className="w-full px-4 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Группы мышц *</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {DEFAULT_MUSCLE_GROUPS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    if (!newMuscleGroups.includes(g)) {
                      setNewMuscleGroups([...newMuscleGroups, g]);
                    }
                  }}
                  className="px-3 py-1 text-xs border border-border rounded-full hover:border-primary hover:bg-primary/5 transition-colors"
                >
                  + {g}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newMuscleGroup}
                onChange={(e) => setNewMuscleGroup(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addMuscleGroupTag();
                  }
                }}
                placeholder="Своя группа мышц"
                className="flex-1 px-3 py-2 bg-input-background border border-border rounded-lg text-sm"
              />
              <button
                type="button"
                onClick={addMuscleGroupTag}
                className="px-4 py-2 border border-border rounded-lg hover:bg-accent text-sm"
              >
                Добавить
              </button>
            </div>
            {newMuscleGroups.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {newMuscleGroups.map((g) => (
                  <span
                    key={g}
                    className="inline-flex items-center gap-1 px-3 py-1 text-xs bg-primary/10 text-primary rounded-full"
                  >
                    {g}
                    <button
                      type="button"
                      onClick={() => setNewMuscleGroups(newMuscleGroups.filter((x) => x !== g))}
                      className="hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isBodyweight}
              onChange={(e) => setIsBodyweight(e.target.checked)}
              className="w-4 h-4 rounded"
            />
            <span className="text-sm">С весом тела</span>
          </label>
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 text-sm font-medium"
          >
            {isSaving ? 'Сохранение…' : 'Сохранить упражнение'}
          </button>
        </form>
      )}

      {isLoading && (
        <div className="text-center py-16 bg-card border border-border rounded-xl">
          <p className="text-muted-foreground">Загрузка упражнений...</p>
        </div>
      )}

      {loadError && (
        <div className="text-center py-16 bg-card border border-border rounded-xl">
          <p className="text-red-500 mb-2">{loadError}</p>
          <p className="text-muted-foreground">Попробуйте обновить страницу.</p>
        </div>
      )}

      {!isLoading && !loadError && (
        <>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск упражнений..."
                className="w-full pl-10 pr-4 py-3 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <select
              value={selectedMuscleGroup}
              onChange={(e) => setSelectedMuscleGroup(e.target.value)}
              className="px-4 py-3 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">Все группы мышц</option>
              {allMuscleGroups.map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </select>
          </div>

          {filteredExercises.length === 0 ? (
            <div className="text-center py-16 bg-card border border-border rounded-xl">
              <div className="flex justify-center mb-4">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-muted">
                  <Search className="h-10 w-10 text-muted-foreground" />
                </div>
              </div>
              <h3 className="mb-2">Упражнения не найдены</h3>
              <p className="text-muted-foreground">Попробуйте изменить параметры поиска</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredExercises.map((exercise) => (
                <button
                  key={String(exercise.id)}
                  onClick={() => navigate(`/exercises/${exercise.id}`)}
                  className="bg-card border border-border rounded-xl p-6 hover:border-primary hover:shadow-lg transition-all text-left cursor-pointer"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 mb-4">
                    <Dumbbell className="h-7 w-7 text-primary" />
                  </div>

                  <h3 className="mb-2">{exercise.name}</h3>
                  {exercise.description && (
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{exercise.description}</p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {exercise.muscleGroups.map((group) => (
                      <span
                        key={group}
                        className="px-3 py-1 text-xs bg-accent text-accent-foreground rounded-full"
                      >
                        {group}
                      </span>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          )}

          <div className="bg-card border border-border rounded-xl p-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 text-center">
              <div>
                <div className="text-3xl font-bold text-primary mb-1">{exercises.length}</div>
                <div className="text-sm text-muted-foreground">Всего упражнений</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary mb-1">{allMuscleGroups.length}</div>
                <div className="text-sm text-muted-foreground">Групп мышц</div>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <div className="text-3xl font-bold text-primary mb-1">{filteredExercises.length}</div>
                <div className="text-sm text-muted-foreground">В результатах поиска</div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );

  if (showHeader) {
    return (
      <div className="min-h-screen flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex h-16 items-center justify-between">
              <Link to="/" className="flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                  <Dumbbell className="h-6 w-6 text-primary-foreground" />
                </div>
                <span className="text-xl font-bold">FitTracker</span>
              </Link>

              <Link
                to="/login"
                className="px-6 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
              >
                Войти
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {content}
        </main>

        <Footer />
      </div>
    );
  }

  return content;
}
