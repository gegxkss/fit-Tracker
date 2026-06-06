import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from './AuthContext';
import * as api from '../api';
import { Dumbbell, Plus } from 'lucide-react';

interface Set {
  id: string;
  exerciseId: string;
  exerciseName: string;
  weight: number;
  reps: number;
  restSeconds: number;
}

interface WorkoutTemplate {
  id: string;
  userId: string;
  name: string;
  description?: string;
  isBodyweight?: boolean;
  sets: Set[];
  isOfficial?: boolean;
  authorName?: string;
}

interface WorkoutSession {
  id: string;
  userId: string;
  templateId?: string;
  templateName: string;
  startedAt: string;
  sets: { setId: string; completed: boolean }[];
}

export function NewWorkout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [userTemplates, setUserTemplates] = useState<WorkoutTemplate[]>([]);
  const [allTemplates, setAllTemplates] = useState<WorkoutTemplate[]>([]);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(true);

  useEffect(() => {
    if (!user) return;

    (async () => {
      setIsLoadingTemplates(true);
      try {
        const templates = (await api.getWorkoutTemplates()) as WorkoutTemplate[];
        setAllTemplates(templates);
        setUserTemplates(templates.filter((t) => !t.isOfficial && String(t.userId) === user.id));
      } catch (error) {
        console.error('Failed to load templates', error);
      } finally {
        setIsLoadingTemplates(false);
      }
    })();
  }, [user]);

  const startWorkout = async (templateId: string | null, templateName: string, sets: Set[] = []) => {
    if (!user) {
      alert('Войдите в аккаунт, чтобы начать тренировку');
      return;
    }

    const sessionSets = sets.map((s, index) => {
      const fromTemplate = s as Set & { repsPlanned?: number };
      return {
        exerciseId: Number(s.exerciseId),
        setNumber: index + 1,
        weightKg: s.weight || undefined,
        repsDone: s.reps || fromTemplate.repsPlanned || undefined,
        isCompleted: false,
      };
    });

    const newSession = {
      templateId: templateId ? Number(templateId) : undefined,
      templateName,
      startedAt: new Date().toISOString(),
      sets: sessionSets,
    };

    try {
      const created = (await api.createWorkoutSession(newSession as any)) as any;
      navigate(`/workouts/session/${created.id}`);
    } catch (error) {
      console.error('Failed to create workout session', error);
      alert('Не удалось создать тренировку');
    }
  };

  const readyMadeTemplates = allTemplates.filter((t: WorkoutTemplate) => t.isOfficial);

  return (
    <div className="space-y-6">
      <div>
        <h1>Выбор тренировки</h1>
        <p className="text-muted-foreground mt-1">Выберите программу или начните пустую тренировку</p>
      </div>

      {isLoadingTemplates ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
          Загрузка шаблонов тренировки...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <button
            onClick={() => startWorkout(null, 'Свободная тренировка')}
            className="bg-gradient-to-br from-primary/10 to-orange-500/10 border-2 border-dashed border-primary/30 rounded-xl p-8 hover:border-primary hover:from-primary/20 hover:to-orange-500/20 transition-all text-left group"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mb-4 group-hover:bg-primary/20 transition-colors">
              <Plus className="h-8 w-8 text-primary" />
            </div>
            <h3 className="mb-2">Пустая тренировка</h3>
            <p className="text-sm text-muted-foreground">Создайте тренировку с нуля без шаблона</p>
          </button>

          {userTemplates.length === 0 && readyMadeTemplates.length === 0 ? (
            <div className="col-span-full rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
              У вас пока нет своих шаблонов. Начните свободную тренировку или подберите готовый шаблон.
            </div>
          ) : (
            <>
              {userTemplates.map((template) => (
                <button
                  key={template.id}
                  onClick={() => startWorkout(template.id, template.name, template.sets)}
                  className="bg-card border border-border rounded-xl overflow-hidden hover:border-primary hover:shadow-lg transition-all text-left"
                >
                  <div className="h-32 bg-gradient-to-br from-primary/10 to-orange-500/10 flex items-center justify-center">
                    <Dumbbell className="h-12 w-12 text-primary/40" />
                  </div>

                  <div className="p-6">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="flex-1 truncate font-semibold">{template.name}</h3>
                      {template.isBodyweight && (
                        <span className="ml-2 px-2 py-1 text-xs bg-accent text-accent-foreground rounded-full flex-shrink-0">
                          Вес тела
                        </span>
                      )}
                    </div>
                    {template.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{template.description}</p>
                    )}
                    <div className="text-xs text-muted-foreground">
                      {template.sets?.length || 0} подходов
                    </div>
                  </div>
                </button>
              ))}

              {readyMadeTemplates.map((template) => (
                <button
                  key={template.id}
                  onClick={() => startWorkout(template.id, template.name, template.sets)}
                  className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border border-green-500/30 rounded-xl overflow-hidden hover:border-green-500 hover:shadow-lg transition-all text-left"
                >
                  <div className="h-32 bg-gradient-to-br from-green-500/20 to-emerald-500/20 flex items-center justify-center">
                    <Dumbbell className="h-12 w-12 text-green-500/40" />
                  </div>

                  <div className="p-6">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="flex-1 truncate font-semibold">{template.name}</h3>
                      <span className="ml-2 px-2 py-1 text-xs bg-green-500/20 text-green-700 rounded-full flex-shrink-0 whitespace-nowrap">
                        Авторская
                      </span>
                    </div>
                    {template.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{template.description}</p>
                    )}
                    <div className="text-xs text-muted-foreground">
                      {template.sets?.length || 0} подходов
                    </div>
                  </div>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
