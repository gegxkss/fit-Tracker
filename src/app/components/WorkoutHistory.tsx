import { useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import * as api from '../api';
import { Calendar, Dumbbell, Clock, Smile } from 'lucide-react';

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
}

export function WorkoutHistory() {
    const { user } = useAuth();
    const [sessions, setSessions] = useState<WorkoutSession[]>([]);
    const [filter, setFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');

    useEffect(() => {
        if (!user) return;

        (async () => {
            try {
                const data = (await api.getWorkoutSessions()) as any[];
                const userSessions = data
                    .filter((s) => String(s.userId) === user.id && s.completedAt)
                    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
                    .map((s) => ({
                        ...s,
                        id: String(s.id),
                        userId: String(s.userId),
                    }));
                setSessions(userSessions);
            } catch (error) {
                console.error('Failed to load workout history', error);
            }
        })();
    }, [user]);

    const filterSessions = () => {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const weekAgo = new Date(today);
        weekAgo.setDate(weekAgo.getDate() - 7);
        const monthAgo = new Date(today);
        monthAgo.setMonth(monthAgo.getMonth() - 1);

        return sessions.filter((session) => {
            const sessionDate = new Date(session.completedAt!);
            switch (filter) {
                case 'today':
                    return sessionDate >= today;
                case 'week':
                    return sessionDate >= weekAgo;
                case 'month':
                    return sessionDate >= monthAgo;
                default:
                    return true;
            }
        });
    };

    const getMoodEmoji = (mood?: number) => {
        if (!mood) return '😐';
        if (mood >= 4) return '😄';
        if (mood >= 3) return '🙂';
        if (mood >= 2) return '😐';
        return '😕';
    };

    const filteredSessions = filterSessions();

    const stats = {
        total: filteredSessions.length,
        totalTime: filteredSessions.reduce((acc, s) => acc + (s.durationMin || 0), 0),
        avgTime: filteredSessions.length > 0
            ? Math.round(filteredSessions.reduce((acc, s) => acc + (s.durationMin || 0), 0) / filteredSessions.length)
            : 0,
    };

    return (
        <div className="space-y-6">
            <div>
                <h1>История тренировок</h1>
                <p className="text-muted-foreground mt-1">Просмотрите все завершенные тренировки</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-card border border-border rounded-xl p-6">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                            <Dumbbell className="h-5 w-5 text-primary" />
                        </div>
                        <span className="text-xs text-muted-foreground">Всего</span>
                    </div>
                    <div className="text-3xl font-bold mb-1">{stats.total}</div>
                    <div className="text-sm text-muted-foreground">Тренировок</div>
                </div>

                <div className="bg-card border border-border rounded-xl p-6">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/10">
                            <Clock className="h-5 w-5 text-orange-500" />
                        </div>
                        <span className="text-xs text-muted-foreground">Итого</span>
                    </div>
                    <div className="text-3xl font-bold mb-1">{stats.totalTime}</div>
                    <div className="text-sm text-muted-foreground">Минут</div>
                </div>

                <div className="bg-card border border-border rounded-xl p-6">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
                            <Clock className="h-5 w-5 text-green-500" />
                        </div>
                        <span className="text-xs text-muted-foreground">Среднее</span>
                    </div>
                    <div className="text-3xl font-bold mb-1">{stats.avgTime}</div>
                    <div className="text-sm text-muted-foreground">Минут</div>
                </div>
            </div>

            {/* Filters */}
            <div className="flex gap-2 border-b border-border">
                {(['all', 'today', 'week', 'month'] as const).map((f) => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-6 py-3 font-medium border-b-2 transition-colors ${filter === f
                            ? 'border-primary text-primary'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                    >
                        {f === 'all' ? 'Все' : f === 'today' ? 'Сегодня' : f === 'week' ? 'Неделя' : 'Месяц'}
                    </button>
                ))}
            </div>

            {/* Sessions List */}
            {filteredSessions.length === 0 ? (
                <div className="text-center py-16 bg-card border border-border rounded-xl">
                    <div className="flex justify-center mb-4">
                        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-muted">
                            <Dumbbell className="h-10 w-10 text-muted-foreground" />
                        </div>
                    </div>
                    <h3 className="mb-2">Нет тренировок</h3>
                    <p className="text-muted-foreground">В этом периоде еще нет завершенных тренировок</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredSessions.map((session) => {
                        const sessionDate = new Date(session.completedAt!);
                        const dateStr = sessionDate.toLocaleDateString('ru-RU', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                        });
                        const timeStr = sessionDate.toLocaleTimeString('ru-RU', {
                            hour: '2-digit',
                            minute: '2-digit',
                        });

                        return (
                            <div key={session.id} className="bg-card border border-border rounded-xl p-6 hover:border-primary transition-colors">
                                <div className="flex items-start justify-between mb-4">
                                    <div className="flex-1">
                                        <h3 className="font-semibold mb-1">{session.templateName}</h3>
                                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                            <div className="flex items-center gap-1">
                                                <Calendar className="h-4 w-4" />
                                                <span>{dateStr} в {timeStr}</span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Clock className="h-4 w-4" />
                                                <span>{session.durationMin} минут</span>
                                            </div>
                                            {session.mood && (
                                                <div className="flex items-center gap-1">
                                                    <Smile className="h-4 w-4" />
                                                    <span>{getMoodEmoji(session.mood)} {session.mood}/5</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-3xl ml-4">{getMoodEmoji(session.mood)}</div>
                                </div>

                                {session.notes && (
                                    <div className="p-3 bg-background rounded-lg border border-border text-sm text-muted-foreground">
                                        {session.notes}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
