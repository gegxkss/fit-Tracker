const API_BASE = import.meta.env.VITE_API_BASE || '/api';

type ApiOptions = RequestInit & { headers?: Record<string, string> };

function getCurrentUserId(): string | null {
    const stored = localStorage.getItem('currentUser');
    if (!stored) return null;
    try {
        const data = JSON.parse(stored);
        const id = data?.id;
        if (!id) {
            localStorage.removeItem('currentUser');
            return null;
        }
        const idStr = String(id);
        if (!/^[0-9]+$/.test(idStr)) {
            localStorage.removeItem('currentUser');
            return null;
        }
        return idStr;
    } catch {
        localStorage.removeItem('currentUser');
        return null;
    }
}

async function apiFetch(path: string, options: ApiOptions = {}) {
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
    };

    const userId = getCurrentUserId();
    if (userId) {
        headers['X-User-Id'] = userId;
    }

    const response = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
    });

    if (response.status === 204) {
        return null;
    }

    const data = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error((data && data.error) || 'Server error');
    }

    return data;
}

export interface User {
    id: string;
    email: string;
    username: string;
    role?: 'admin' | 'user';
    birthDate?: string;
    heightCm?: number;
    gender?: string;
}

export interface AdminUserRow {
    id: number;
    email: string;
    username: string;
    role: string;
    roleLabel: string;
    createdAt: string;
    status: string;
}

export interface AdminExerciseRow {
    id: number;
    name: string;
    description: string;
    muscleGroups: string;
    isBodyweight: boolean;
    isBodyweightLabel: string;
    status: string;
}

export interface AdminMuscleGroupRow {
    id: number;
    name: string;
    status: string;
}

export interface AdminTemplateRow {
    id: number;
    name: string;
    description: string;
    authorName: string;
    exercisesSummary: string;
    isOfficial: boolean;
    status: string;
}

export interface AdminMeasurementRow {
    id: number;
    userName: string;
    userEmail: string;
    logDate: string;
    weightKg: number;
    chestCm: string;
    waistCm: string;
    hipsCm: string;
}

export interface Goal {
    id: string;
    userId: string;
    goalType: 'weight_loss' | 'muscle_gain' | 'strength';
    targetWeightKg?: number;
    targetCaloriesPerDay?: number;
    targetDate?: string;
    isActive: boolean;
}

export interface BodyMeasurement {
    id: string;
    userId: string;
    logDate: string;
    weightKg: number;
    chestCm?: number;
    waistCm?: number;
    hipsCm?: number;
    notes?: string;
}

export interface Exercise {
    id: string;
    name: string;
    description?: string;
    photo?: string;
    isBodyweight: boolean;
    muscleGroups: string[];
}

export interface TemplateExercise {
    id?: string;
    exerciseId: string | number;
    exerciseName?: string;
    setsPlanned: number;
    repsPlanned: number;
    restSec: number;
    orderIndex?: number;
}

export interface WorkoutTemplate {
    id?: string;
    userId: string | number;
    name: string;
    description?: string;
    sets: TemplateExercise[];
    isOfficial?: boolean;
    authorName?: string;
}

export interface WorkoutSet {
    id?: string;
    workoutLogId?: string;
    exerciseId: string;
    setNumber: number;
    weightKg?: number;
    repsDone?: number;
    isCompleted: boolean;
}

export interface WorkoutSession {
    id?: string;
    userId: string;
    templateId?: string;
    templateName: string;
    startedAt: string;
    durationMin?: number;
    mood?: number;
    completedAt?: string;
    notes?: string;
    sets?: WorkoutSet[];
}

export async function login(email: string, password: string) {
    return await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
    });
}

export async function register(email: string, username: string, password: string) {
    return await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, username, password }),
    });
}

export async function getCurrentUser() {
    return await apiFetch('/users/me', { method: 'GET' });
}

export async function updateProfile(data: { birthDate?: string; heightCm?: number; gender?: string }) {
    return await apiFetch('/users/me', {
        method: 'PUT',
        body: JSON.stringify(data),
    });
}

export async function getGoal() {
    return await apiFetch('/goals', { method: 'GET' });
}

export async function saveGoal(data: {
    goalType: 'weight_loss' | 'muscle_gain' | 'strength';
    targetWeightKg?: number;
    targetCaloriesPerDay?: number;
    targetDate?: string;
}) {
    return await apiFetch('/goals', {
        method: 'PUT',
        body: JSON.stringify(data),
    });
}

export async function getBodyMeasurements() {
    return await apiFetch('/body-measurements', { method: 'GET' });
}

export async function addBodyMeasurement(data: {
    logDate: string;
    weightKg: number;
    chestCm?: number;
    waistCm?: number;
    hipsCm?: number;
    notes?: string;
}) {
    return await apiFetch('/body-measurements', {
        method: 'POST',
        body: JSON.stringify(data),
    });
}

export async function getExercises() {
    return await apiFetch('/exercises', { method: 'GET' });
}

export async function getExercise(id: string) {
    return await apiFetch(`/exercises/${id}`, { method: 'GET' });
}

export async function createExercise(data: {
    name: string;
    description?: string;
    isBodyweight?: boolean;
    muscleGroups: string[];
}) {
    return await apiFetch('/exercises', {
        method: 'POST',
        body: JSON.stringify(data),
    });
}

export async function getWorkoutTemplates() {
    return await apiFetch('/workout-templates', { method: 'GET' });
}

export async function getWorkoutTemplate(id: string) {
    return await apiFetch(`/workout-templates/${id}`, { method: 'GET' });
}

export async function saveWorkoutTemplate(template: WorkoutTemplate) {
    if (template.id) {
        return await apiFetch(`/workout-templates/${template.id}`, {
            method: 'PUT',
            body: JSON.stringify(template),
        });
    }
    return await apiFetch('/workout-templates', {
        method: 'POST',
        body: JSON.stringify(template),
    });
}

export async function deleteWorkoutTemplate(id: string) {
    return await apiFetch(`/workout-templates/${id}`, {
        method: 'DELETE',
    });
}

export async function getWorkoutSessions() {
    return await apiFetch('/workout-sessions', { method: 'GET' });
}

export async function createWorkoutSession(session: WorkoutSession) {
    return await apiFetch('/workout-sessions', {
        method: 'POST',
        body: JSON.stringify(session),
    });
}

export async function getWorkoutSession(id: string) {
    return await apiFetch(`/workout-sessions/${id}`, { method: 'GET' });
}

export async function updateWorkoutSession(id: string, session: Partial<WorkoutSession>) {
    return await apiFetch(`/workout-sessions/${id}`, {
        method: 'PUT',
        body: JSON.stringify(session),
    });
}

export async function adminGetStats() {
    return (await apiFetch('/admin/stats')) as Record<string, number>;
}

export async function adminGetUsers(showDeleted = false) {
    const q = showDeleted ? '?showDeleted=true' : '';
    return (await apiFetch(`/admin/users${q}`)) as AdminUserRow[];
}

export async function adminDeleteUser(id: string) {
    return await apiFetch(`/admin/users/${id}`, { method: 'DELETE' });
}

export async function adminGetExercises(showDeleted = false) {
    const q = showDeleted ? '?showDeleted=true' : '';
    return (await apiFetch(`/admin/exercises${q}`)) as AdminExerciseRow[];
}

export async function adminCreateExercise(data: {
    name: string;
    description?: string;
    isBodyweight?: boolean;
    muscleGroups: string[];
}) {
    return await apiFetch('/admin/exercises', { method: 'POST', body: JSON.stringify(data) });
}

export async function adminDeleteExercise(id: string) {
    return await apiFetch(`/admin/exercises/${id}`, { method: 'DELETE' });
}

export async function adminGetMuscleGroups() {
    return (await apiFetch('/admin/muscle-groups')) as AdminMuscleGroupRow[];
}

export async function adminCreateMuscleGroup(name: string) {
    return await apiFetch('/admin/muscle-groups', { method: 'POST', body: JSON.stringify({ name }) });
}

export async function adminDeleteMuscleGroup(id: string) {
    return await apiFetch(`/admin/muscle-groups/${id}`, { method: 'DELETE' });
}

export async function adminGetOfficialTemplates(showDeleted = false) {
    const q = showDeleted ? '?showDeleted=true' : '';
    return (await apiFetch(`/admin/official-templates${q}`)) as AdminTemplateRow[];
}

export async function adminGetOfficialTemplate(id: string) {
    return (await apiFetch(`/admin/official-templates/${id}`)) as WorkoutTemplate;
}

export async function adminCreateOfficialTemplate(template: WorkoutTemplate) {
    return await apiFetch('/admin/official-templates', {
        method: 'POST',
        body: JSON.stringify(template),
    });
}

export async function adminUpdateOfficialTemplate(id: string, template: WorkoutTemplate) {
    return await apiFetch(`/admin/official-templates/${id}`, {
        method: 'PUT',
        body: JSON.stringify(template),
    });
}

export async function adminDeleteOfficialTemplate(id: string) {
    return await apiFetch(`/admin/official-templates/${id}`, { method: 'DELETE' });
}

export async function adminGetMeasurements(user = '') {
    const q = user ? `?user=${encodeURIComponent(user)}` : '';
    return (await apiFetch(`/admin/measurements${q}`)) as AdminMeasurementRow[];
}
