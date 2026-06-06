import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useAuth } from './AuthContext';
import * as api from '../api';
import { Play, Pause, Check, X, ArrowLeft, Smile } from 'lucide-react';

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
    sets: Set[];
}

interface WorkoutSet {
    id?: string;
    setNumber: number;
    exerciseId: string;
    exerciseName?: string;
    weightKg?: number;
    repsDone?: number;
    isCompleted: boolean;
}

interface WorkoutSession {
    id: string;
    userId: string;
    templateId?: string;
    templateName: string;
    startedAt: string;
    completedAt?: string;
    durationMin?: number;
    mood?: number;
    notes?: string;
    sets: WorkoutSet[];
}

export function WorkoutSession() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [template, setTemplate] = useState<WorkoutTemplate | null>(null);
    const [session, setSession] = useState<WorkoutSession | null>(null);
    const [isRunning, setIsRunning] = useState(false);
    const [startTime, setStartTime] = useState<number>(0);
    const [elapsedTime, setElapsedTime] = useState(0);
    const [currentSetIndex, setCurrentSetIndex] = useState(0);
    const [showMoodForm, setShowMoodForm] = useState(false);
    const [mood, setMood] = useState(5);
    const [notes, setNotes] = useState('');

    useEffect(() => {
        if (!user || !id) return;

        (async () => {
            try {
                const sessionData = (await api.getWorkoutSession(id)) as any;
                if (!sessionData || Number(sessionData.userId) !== Number(user.id)) {
                    return;
                }

                const sets: WorkoutSet[] = (sessionData.sets || []).map((set: any) => ({
                    id: set.id ? String(set.id) : undefined,
                    setNumber: set.setNumber,
                    exerciseId: String(set.exerciseId),
                    exerciseName: '',
                    weightKg: set.weightKg ?? undefined,
                    repsDone: set.repsDone ?? undefined,
                    isCompleted: set.isCompleted,
                }));

                const sessionValue: WorkoutSession = {
                    id: String(sessionData.id),
                    userId: String(sessionData.userId),
                    templateId: sessionData.templateId ? String(sessionData.templateId) : undefined,
                    templateName: sessionData.templateName,
                    startedAt: sessionData.startedAt,
                    completedAt: sessionData.completedAt,
                    durationMin: sessionData.durationMin,
                    mood: sessionData.mood,
                    notes: sessionData.notes,
                    sets,
                };
                setSession(sessionValue);

                if (sessionValue.templateId) {
                    try {
                        const templateData = (await api.getWorkoutTemplate(sessionValue.templateId)) as any;
                        if (templateData) {
                            setTemplate({
                                id: String(templateData.id),
                                userId: String(templateData.userId),
                                name: templateData.name,
                                sets: (templateData.sets || []).map((set: any) => ({
                                    id: set.id ? String(set.id) : Date.now().toString(),
                                    exerciseId: String(set.exerciseId),
                                    exerciseName: set.exerciseName || '',
                                    weight: 0,
                                    reps: set.repsPlanned || 0,
                                    restSeconds: set.restSec || 60,
                                })),
                            });
                        }
                    } catch {
                        // ignore
                    }
                } else {
                    const exposeExercises = (await api.getExercises()) as any[];
                    const exerciseMap = new Map<string, string>(
                        exposeExercises.map((ex) => [String(ex.id), ex.name])
                    );
                    setTemplate({
                        id: '',
                        userId: user.id,
                        name: sessionValue.templateName,
                        sets: sessionValue.sets.map((set) => ({
                            id: set.id || String(set.setNumber),
                            exerciseId: set.exerciseId,
                            exerciseName: exerciseMap.get(set.exerciseId) || 'Упражнение',
                            weight: set.weightKg || 0,
                            reps: set.repsDone || 0,
                            restSeconds: 60,
                        })),
                    });
                }
            } catch (error) {
                console.error('Failed to load workout session', error);
            }
        })();
    }, [user, id]);

    // Timer
    useEffect(() => {
        let interval: number | undefined;
        if (isRunning && startTime) {
            interval = window.setInterval(() => {
                setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
            }, 1000) as unknown as number;
        }
        return () => {
            if (interval !== undefined) {
                clearInterval(interval);
            }
        };
    }, [isRunning, startTime]);

    if (!session || !template) {
        return (
            <div className="text-center py-16">
                <p className="text-muted-foreground">Загрузка...</p>
            </div>
        );
    }

    const handleStartWorkout = () => {
        setStartTime(Date.now());
        setIsRunning(true);
    };

    const handlePauseWorkout = () => {
        setIsRunning(false);
    };

    const handleSetComplete = (completed: boolean) => {
        const updatedSets = [...session.sets];
        updatedSets[currentSetIndex] = {
            ...updatedSets[currentSetIndex],
            isCompleted: completed,
        };
        setSession({ ...session, sets: updatedSets });

        if (completed && currentSetIndex < template.sets.length - 1) {
            setCurrentSetIndex(currentSetIndex + 1);
        }
    };

    const handleFinishWorkout = () => {
        setShowMoodForm(true);
        setIsRunning(false);
    };

    const handleSaveWorkout = async () => {
        if (!session) return;
        const durationMin = Math.floor(elapsedTime / 60);
        const payload = {
            durationMin,
            mood,
            completedAt: new Date().toISOString(),
            notes,
            sets: session.sets.map((set) => ({
                setNumber: set.setNumber,
                exerciseId: Number(set.exerciseId),
                weightKg: set.weightKg,
                repsDone: set.repsDone,
                isCompleted: set.isCompleted,
            })),
        };

        try {
            await api.updateWorkoutSession(session.id, payload as any);
            navigate('/dashboard');
        } catch (error) {
            console.error('Failed to save workout session', error);
            alert('Не удалось сохранить тренировку');
        }
    };

    const currentSet = template.sets[currentSetIndex];
    const completedSetsCount = session.sets.filter((s) => s.isCompleted).length;
    const formatTime = (seconds: number) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    if (showMoodForm) {
        return (
            <div className="max-w-2xl mx-auto">
                <div className="bg-card border border-border rounded-xl p-8 space-y-6">
                    <div>
                        <h2 className="mb-2">Тренировка завершена! 🎉</h2>
                        <p className="text-muted-foreground">Как вы себя ощущали?</p>
                    </div>

                    <div className="bg-background rounded-lg p-6 text-center">
                        <div className="text-6xl mb-4">
                            {mood >= 4 ? '😄' : mood >= 3 ? '🙂' : mood >= 2 ? '😐' : '😕'}
                        </div>
                        <div className="flex items-center justify-between mb-6 bg-card p-4 rounded-lg">
                            <span>Настроение</span>
                            <span className="text-2xl font-bold text-primary">{mood}/5</span>
                        </div>
                        <input
                            type="range"
                            min="1"
                            max="5"
                            value={mood}
                            onChange={(e) => setMood(parseInt(e.target.value))}
                            className="w-full"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-2">Заметки (опционально)</label>
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Как прошла тренировка? Замечания..."
                            rows={4}
                            className="w-full px-4 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <button
                            onClick={handleSaveWorkout}
                            className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
                        >
                            Сохранить
                        </button>
                        <button
                            onClick={() => setShowMoodForm(false)}
                            className="px-6 py-3 border border-border rounded-lg hover:bg-accent transition-colors"
                        >
                            Назад
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <button
                    onClick={() => navigate('/workouts/new')}
                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Назад</span>
                </button>
                <div className="text-right">
                    <h1>{template.name}</h1>
                    <p className="text-muted-foreground">{completedSetsCount} из {template.sets.length} подходов</p>
                </div>
            </div>

            {/* Timer and Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-card border border-border rounded-xl p-6 text-center">
                    <div className="text-4xl font-bold text-primary font-mono">{formatTime(elapsedTime)}</div>
                    <div className="text-sm text-muted-foreground mt-2">Прошло времени</div>
                </div>

                <div className="bg-card border border-border rounded-xl p-6 text-center">
                    <div className="text-4xl font-bold text-primary">{completedSetsCount}</div>
                    <div className="text-sm text-muted-foreground mt-2">Завершено подходов</div>
                </div>

                <div className="bg-card border border-border rounded-xl p-6 text-center">
                    <div className="text-4xl font-bold text-primary">{template.sets.length}</div>
                    <div className="text-sm text-muted-foreground mt-2">Всего подходов</div>
                </div>
            </div>

            {/* Current Set */}
            {currentSet && (
                <div className="bg-gradient-to-br from-primary/10 to-orange-500/10 border border-primary/20 rounded-xl p-8 space-y-6">
                    <div>
                        <h2 className="text-3xl mb-2">{currentSet.exerciseName}</h2>
                        <p className="text-lg text-muted-foreground">Подход {currentSetIndex + 1} из {template.sets.length}</p>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                        <div className="bg-background/80 rounded-lg p-4 text-center border border-border">
                            <div className="text-4xl font-bold text-primary">{currentSet.weight}</div>
                            <div className="text-sm text-muted-foreground mt-2">Килограммы</div>
                        </div>

                        <div className="bg-background/80 rounded-lg p-4 text-center border border-border">
                            <div className="text-4xl font-bold text-primary">{currentSet.reps}</div>
                            <div className="text-sm text-muted-foreground mt-2">Повторения</div>
                        </div>

                        <div className="bg-background/80 rounded-lg p-4 text-center border border-border">
                            <div className="text-4xl font-bold text-primary">{currentSet.restSeconds}</div>
                            <div className="text-sm text-muted-foreground mt-2">Отдых (сек)</div>
                        </div>
                    </div>

                    <div className="flex gap-4">
                        {!isRunning ? (
                            <button
                                onClick={handleStartWorkout}
                                className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-lg font-medium"
                            >
                                <Play className="h-5 w-5" />
                                Начать подход
                            </button>
                        ) : (
                            <button
                                onClick={handlePauseWorkout}
                                className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors text-lg font-medium"
                            >
                                <Pause className="h-5 w-5" />
                                Пауза
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <button
                            onClick={() => handleSetComplete(true)}
                            className="flex items-center justify-center gap-2 px-6 py-3 bg-green-500/10 text-green-600 border border-green-500/30 rounded-lg hover:bg-green-500/20 transition-colors font-medium"
                        >
                            <Check className="h-5 w-5" />
                            Завершить подход
                        </button>

                        <button
                            onClick={() => handleSetComplete(false)}
                            className="flex items-center justify-center gap-2 px-6 py-3 bg-destructive/10 text-destructive border border-destructive/30 rounded-lg hover:bg-destructive/20 transition-colors font-medium"
                        >
                            <X className="h-5 w-5" />
                            Пропустить
                        </button>
                    </div>
                </div>
            )}

            {/* Progress Bar */}
            <div className="space-y-2">
                <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Прогресс</span>
                    <span className="font-medium">{Math.round((completedSetsCount / template.sets.length) * 100)}%</span>
                </div>
                <div className="w-full h-3 bg-background rounded-full overflow-hidden border border-border">
                    <div
                        className="h-full bg-gradient-to-r from-primary to-orange-500 transition-all duration-300"
                        style={{ width: `${(completedSetsCount / template.sets.length) * 100}%` }}
                    />
                </div>
            </div>

            {/* Finish Button */}
            <button
                onClick={handleFinishWorkout}
                className="w-full px-6 py-4 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium text-lg"
            >
                Завершить тренировку
            </button>
        </div>
    );
}
