import { useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router';
import { useAuth } from './AuthContext';
import * as api from '../api';
import { Plus, Trash2, ArrowLeft } from 'lucide-react';

interface Exercise {
    id: string | number;
    name: string;
    description?: string;
    muscleGroups: string[];
}

function exerciseIdStr(id: string | number): string {
    return String(id);
}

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
    isBodyweight: boolean;
    sets: Set[];
    isReadonly?: boolean;
    originalTemplateId?: string;
}

export function CreateWorkoutTemplate() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [template, setTemplate] = useState<WorkoutTemplate>({
        id: '',
        userId: '',
        name: '',
        description: '',
        isBodyweight: false,
        sets: [],
    });

    const [exercises, setExercises] = useState<Exercise[]>([]);
    const [selectedExerciseId, setSelectedExerciseId] = useState('');
    const [weight, setWeight] = useState('');
    const [reps, setReps] = useState('');
    const [restSeconds, setRestSeconds] = useState('60');
    const location = useLocation();
    const [addedFromParam, setAddedFromParam] = useState(false);

    useEffect(() => {
        if (user && !template.userId) {
            setTemplate((prev) => ({ ...prev, userId: user.id }));
        }
    }, [user, template.userId]);

    useEffect(() => {
        if (!user) return;

        (async () => {
            try {
                const apiExercises = (await api.getExercises()) as Exercise[];
                setExercises(apiExercises);

                // If opened with ?addExerciseId=..., add default set
                try {
                    const params = new URLSearchParams(location.search);
                    const addId = params.get('addExerciseId');
                    if (addId && !addedFromParam) {
                        const ex = apiExercises.find((e) => exerciseIdStr(e.id) === addId);
                        if (ex) {
                            const newSet: Set = {
                                id: Date.now().toString(),
                                exerciseId: exerciseIdStr(ex.id),
                                exerciseName: ex.name,
                                weight: 0,
                                reps: 10,
                                restSeconds: 60,
                            };
                            setTemplate((t) => ({ ...t, sets: [...t.sets, newSet] }));
                            setAddedFromParam(true);
                        }
                    }
                } catch (e) {
                    // ignore
                }
            } catch (error) {
                console.error('Failed to load exercises', error);
            }

            if (id && id !== 'new') {
                try {
                    const loaded = (await api.getWorkoutTemplate(id)) as any;
                    if (loaded) {
                        setTemplate({
                            id: String(loaded.id),
                            userId: String(loaded.userId),
                            name: loaded.name || '',
                            description: loaded.description || '',
                            isBodyweight: loaded.isBodyweight || false,
                            sets: (loaded.sets || []).map((set: any) => ({
                                id: String(set.id || Date.now()),
                                exerciseId: String(set.exerciseId),
                                exerciseName: set.exerciseName || '',
                                weight: 0,
                                reps: set.repsPlanned || 0,
                                restSeconds: set.restSec || 60,
                            })),
                        });
                    }
                } catch (error) {
                    console.error('Failed to load template', error);
                }
            }
        })();
    }, [id, user]);

    const handleAddSet = () => {
        if (!selectedExerciseId) {
            alert('Выберите упражнение');
            return;
        }

        // allow default values for weight/reps if user left them empty
        const weightVal = weight ? parseFloat(weight) : 0;
        const repsVal = reps ? parseInt(reps) : 10;
        const restVal = restSeconds ? parseInt(restSeconds) : 60;

        console.debug('Adding set', { selectedExerciseId, weightVal, repsVal, restVal });

        const exercise = exercises.find((e) => exerciseIdStr(e.id) === selectedExerciseId);
        if (!exercise) {
            alert('Упражнение не найдено. Обновите страницу и выберите снова.');
            return;
        }

        const newSet: Set = {
            id: Date.now().toString(),
            exerciseId: exerciseIdStr(exercise.id),
            exerciseName: exercise.name,
            weight: weightVal,
            reps: repsVal,
            restSeconds: restVal,
        };

        setTemplate((prev) => ({
            ...prev,
            sets: [...prev.sets, newSet],
        }));

        setSelectedExerciseId('');
        setWeight('');
        setReps('');
        setRestSeconds('60');
    };

    const handleRemoveSet = (setId: string) => {
        setTemplate({
            ...template,
            sets: template.sets.filter((s) => s.id !== setId),
        });
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!template.name.trim()) {
            alert('Введите название программы');
            return;
        }

        if (template.sets.length === 0) {
            alert('Добавьте хотя бы одно упражнение');
            return;
        }

        try {
            const payload = {
                id: template.id && template.id !== '' ? Number(template.id) : undefined,
                userId: Number(template.userId),
                name: template.name,
                description: template.description,
                isBodyweight: template.isBodyweight,
                sets: template.sets.map((set, index) => ({
                    exerciseId: Number(set.exerciseId),
                    exerciseName: set.exerciseName,
                    setsPlanned: 1,
                    repsPlanned: set.reps,
                    restSec: set.restSeconds,
                    orderIndex: index + 1,
                })),
            };

            const saved = await api.saveWorkoutTemplate(payload as any);
            if (saved && saved.id) {
                navigate('/workouts');
            }
        } catch (error) {
            console.error('Failed to save template', error);
            alert('Не удалось сохранить программу');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <button
                    onClick={() => navigate('/workouts')}
                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Назад</span>
                </button>
                <div>
                    <h1>{id === 'new' ? 'Создать программу' : 'Редактировать программу'}</h1>
                    <p className="text-muted-foreground mt-1">Добавьте упражнения и установите вес, повторения, отдых</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main form */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-card border border-border rounded-xl p-6">
                        <form onSubmit={handleSave} className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium mb-2">Название программы *</label>
                                <input
                                    type="text"
                                    value={template.name}
                                    onChange={(e) => setTemplate({ ...template, name: e.target.value })}
                                    placeholder="Например: Программа для новичков"
                                    className="w-full px-4 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-2">Описание</label>
                                <textarea
                                    value={template.description || ''}
                                    onChange={(e) => setTemplate({ ...template, description: e.target.value })}
                                    placeholder="Опишите программу..."
                                    rows={3}
                                    className="w-full px-4 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                            </div>

                            <div className="flex items-center gap-4">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={template.isBodyweight}
                                        onChange={(e) => setTemplate({ ...template, isBodyweight: e.target.checked })}
                                        className="w-4 h-4 rounded"
                                    />
                                    <span className="text-sm">Тренировка с весом тела</span>
                                </label>
                            </div>

                            <div className="flex gap-4">
                                <button
                                    type="submit"
                                    className="flex-1 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
                                >
                                    Сохранить программу
                                </button>
                                <button
                                    type="button"
                                    onClick={() => navigate('/workouts')}
                                    className="flex-1 px-6 py-3 border border-border rounded-lg hover:bg-accent transition-colors"
                                >
                                    Отмена
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Sets List */}
                    {template.sets.length > 0 && (
                        <div className="bg-card border border-border rounded-xl p-6">
                            <h3 className="mb-4 font-semibold">Добавленные упражнения ({template.sets.length})</h3>
                            <div className="space-y-3">
                                {template.sets.map((set, index) => (
                                    <div key={set.id} className="flex items-center justify-between p-4 bg-background rounded-lg border border-border">
                                        <div className="flex-1">
                                            <div className="font-medium">{index + 1}. {set.exerciseName}</div>
                                            <div className="text-sm text-muted-foreground mt-1">
                                                {set.weight}кг × {set.reps} повторений | Отдых: {set.restSeconds}сек
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveSet(set.id)}
                                            className="p-2 hover:bg-destructive/10 rounded-lg transition-colors text-destructive"
                                        >
                                            <Trash2 className="h-5 w-5" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Add exercise panel */}
                <div className="bg-card border border-border rounded-xl p-6 h-fit">
                    <h3 className="mb-4 font-semibold">Добавить упражнение</h3>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium mb-2">Упражнение</label>
                            <select
                                value={selectedExerciseId}
                                onChange={(e) => setSelectedExerciseId(e.target.value)}
                                className="w-full px-3 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                            >
                                <option value="">Выберите упражнение</option>
                                {exercises.map((ex) => (
                                    <option key={exerciseIdStr(ex.id)} value={exerciseIdStr(ex.id)}>
                                        {ex.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">Вес (кг)</label>
                            <input
                                type="number"
                                value={weight}
                                onChange={(e) => setWeight(e.target.value)}
                                placeholder="0"
                                step="0.5"
                                className="w-full px-3 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">Повторения</label>
                            <input
                                type="number"
                                value={reps}
                                onChange={(e) => setReps(e.target.value)}
                                placeholder="0"
                                className="w-full px-3 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">Отдых (сек)</label>
                            <input
                                type="number"
                                value={restSeconds}
                                onChange={(e) => setRestSeconds(e.target.value)}
                                placeholder="60"
                                className="w-full px-3 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                            />
                        </div>

                        <button
                            type="button"
                            onClick={handleAddSet}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Добавить</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
