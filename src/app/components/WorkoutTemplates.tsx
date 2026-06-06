import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from './AuthContext';
import * as api from '../api';
import { Plus, Edit, Trash2, Dumbbell, Copy } from 'lucide-react';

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
  photo?: string;
  isBodyweight?: boolean;
  sets: Set[];
  isOfficial?: boolean;
  authorName?: string;
}

export function WorkoutTemplates() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [userTemplates, setUserTemplates] = useState<WorkoutTemplate[]>([]);
  const [readyMadeTemplates, setReadyMadeTemplates] = useState<WorkoutTemplate[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadTemplates = async () => {
    if (!user) return;
    try {
      const templates = (await api.getWorkoutTemplates()) as WorkoutTemplate[];
        const userOwned = templates.filter((t) => !t.isOfficial && String(t.userId) === user.id);
        const readyMade = templates.filter((t) => t.isOfficial);
      setUserTemplates(userOwned);
      setReadyMadeTemplates(readyMade);
    } catch (error) {
      console.error('Failed to load workout templates', error);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, [user]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Удалить программу «${name}»? Это действие нельзя отменить.`)) return;
    setDeletingId(id);
    try {
      await api.deleteWorkoutTemplate(id);
      setUserTemplates((prev) => prev.filter((t) => String(t.id) !== id));
    } catch (error) {
      console.error('Failed to delete template', error);
      alert('Не удалось удалить программу');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCloneTemplate = async (template: WorkoutTemplate) => {
    if (!user) return;

    try {
      const clonedTemplate = {
        name: `${template.name} (копия)`,
        description: template.description,
        sets: (template.sets || []).map((set: Set & { repsPlanned?: number; restSec?: number }, index) => ({
          exerciseId: Number(set.exerciseId),
          setsPlanned: 1,
          repsPlanned: set.repsPlanned ?? set.reps ?? 10,
          restSec: set.restSec ?? set.restSeconds ?? 60,
          orderIndex: index + 1,
        })),
      };
      const created = (await api.saveWorkoutTemplate(clonedTemplate as Parameters<typeof api.saveWorkoutTemplate>[0])) as WorkoutTemplate;
      await loadTemplates();
      navigate(`/workouts/template/${created.id}`);
    } catch (error) {
      console.error('Failed to clone template', error);
      alert('Не удалось клонировать программу');
    }
  };

  const TemplateCard = ({ template, isReadyMade = false }: { template: WorkoutTemplate; isReadyMade?: boolean }) => (
    <div className="bg-card border border-border rounded-xl overflow-hidden hover:border-primary transition-colors flex flex-col">
      <div className="h-48 bg-gradient-to-br from-primary/10 to-orange-500/10 flex items-center justify-center relative">
        <Dumbbell className="h-16 w-16 text-primary/40" />
        {!isReadyMade && (
          <button
            type="button"
            onClick={() => handleDelete(String(template.id), template.name)}
            disabled={deletingId === String(template.id)}
            title="Удалить программу"
            className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 transition-colors text-xs font-medium shadow-sm disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {deletingId === String(template.id) ? 'Удаление…' : 'Удалить'}
          </button>
        )}
      </div>

      <div className="p-6 flex-1 flex flex-col">
        <div className="flex-1">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1 min-w-0">
              <h3 className="mb-1 truncate">{template.name}</h3>
              {template.description && (
                <p className="text-sm text-muted-foreground line-clamp-2">{template.description}</p>
              )}
            </div>
            {isReadyMade ? (
              <span className="ml-2 px-2 py-1 text-xs bg-green-500/20 text-green-700 rounded-full flex-shrink-0">
                Авторская
              </span>
            ) : template.isBodyweight ? (
              <span className="ml-2 px-2 py-1 text-xs bg-accent text-accent-foreground rounded-full flex-shrink-0">
                Вес тела
              </span>
            ) : null}
          </div>
          <div className="text-xs text-muted-foreground mb-4">
            {template.sets?.length || 0} упражнений
            {isReadyMade && template.authorName && (
              <span className="block mt-1">Автор: {template.authorName}</span>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          {isReadyMade ? (
            <button
              type="button"
              onClick={() => handleCloneTemplate(template)}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium"
            >
              <Copy className="h-4 w-4" />
              <span>Использовать</span>
            </button>
          ) : (
            <Link
              to={`/workouts/template/${template.id}`}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium"
            >
              <Edit className="h-4 w-4" />
              <span>Редактировать</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1>Программы тренировок</h1>
          <p className="text-muted-foreground mt-1">Создавайте и редактируйте свои программы</p>
        </div>
        <Link
          to="/workouts/template/new"
          className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-5 w-5" />
          <span>Создать программу</span>
        </Link>
      </div>

      {readyMadeTemplates.length > 0 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold mb-1">Авторские программы</h2>
            <p className="text-muted-foreground">Готовые программы от тренеров — скопируйте и используйте</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {readyMadeTemplates.map((template) => (
              <TemplateCard key={template.id} template={template} isReadyMade={true} />
            ))}
          </div>
        </div>
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-2xl font-bold mb-1">Мои программы</h2>
            <p className="text-muted-foreground">
              {userTemplates.length > 0
                ? `${userTemplates.length} программ — нажмите «Удалить» на карточке, чтобы убрать лишние`
                : 'Программы, созданные вами'}
            </p>
          </div>
        </div>

        {userTemplates.length === 0 ? (
          <div className="text-center py-16 bg-card border border-border rounded-xl">
            <div className="flex justify-center mb-4">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-muted">
                <Dumbbell className="h-10 w-10 text-muted-foreground" />
              </div>
            </div>
            <h3 className="mb-2">Нет программ тренировок</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Создайте свою первую программу тренировок или используйте готовую программу выше
            </p>
            <Link
              to="/workouts/template/new"
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="h-5 w-5" />
              <span>Создать программу</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {userTemplates.map((template) => (
              <TemplateCard key={template.id} template={template} isReadyMade={false} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
