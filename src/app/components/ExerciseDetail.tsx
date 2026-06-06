import { useParams, useNavigate } from 'react-router';
import { useEffect, useState } from 'react';
import { ArrowLeft, Dumbbell } from 'lucide-react';
import { useAuth } from './AuthContext';
import * as api from '../api';

interface Exercise {
    id: string;
    name: string;
    description?: string;
    muscleGroups: string[];
}

export function ExerciseDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [exercise, setExercise] = useState<Exercise | null>(null);

    useEffect(() => {
        if (!id) return;

        (async () => {
            try {
                const found = (await api.getExercise(id)) as Exercise;
                setExercise(found || null);
            } catch (error) {
                console.error('Failed to load exercise', error);
                setExercise(null);
            }
        })();
    }, [id]);

    if (!exercise) {
        return (
            <div className="text-center py-16">
                <p className="text-muted-foreground">Упражнение не найдено</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
            >
                <ArrowLeft className="h-4 w-4" />
                <span>Назад</span>
            </button>

            <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="h-64 bg-gradient-to-br from-primary/20 to-orange-500/20 flex items-center justify-center">
                    <Dumbbell className="h-24 w-24 text-primary/40" />
                </div>

                <div className="p-8 space-y-6">
                    <div>
                        <h1 className="mb-2">{exercise.name}</h1>
                        <p className="text-lg text-muted-foreground">{exercise.description}</p>
                    </div>

                    <div>
                        <h3 className="mb-3 font-semibold">Задействованные мышцы</h3>
                        <div className="flex flex-wrap gap-2">
                            {exercise.muscleGroups.map((group) => (
                                <span
                                    key={group}
                                    className="px-4 py-2 bg-primary/10 text-primary rounded-full text-sm font-medium"
                                >
                                    {group}
                                </span>
                            ))}
                        </div>
                    </div>

                    <div className="pt-4 border-t border-border">
                        <button
                            onClick={() => {
                                if (!user) {
                                    navigate('/login');
                                    return;
                                }
                                navigate(`/workouts/template/new?addExerciseId=${exercise.id}`);
                            }}
                            className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
                        >
                            Добавить в программу
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
