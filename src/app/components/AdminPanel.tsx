import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from './AuthContext';
import * as api from '../api';
import {
  Shield,
  Users,
  Dumbbell,
  List,
  BookOpen,
  Plus,
  Trash2,
  Edit,
  LayoutDashboard,
} from 'lucide-react';

type Tab = 'programs' | 'exercises' | 'muscles' | 'users';

export function AdminPanel() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('programs');
  const [stats, setStats] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const [programs, setPrograms] = useState<api.AdminTemplateRow[]>([]);
  const [exercises, setExercises] = useState<api.AdminExerciseRow[]>([]);
  const [muscles, setMuscles] = useState<api.AdminMuscleGroupRow[]>([]);
  const [users, setUsers] = useState<api.AdminUserRow[]>([]);

  const [editingProgram, setEditingProgram] = useState<api.WorkoutTemplate | null>(null);
  const [programForm, setProgramForm] = useState({ name: '', description: '' });
  const [catalogExercises, setCatalogExercises] = useState<api.Exercise[]>([]);

  useEffect(() => {
    if (user?.role !== 'admin') {
      navigate('/dashboard');
      return;
    }
    loadAll();
  }, [user, tab]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const s = await api.adminGetStats();
      setStats(s);
      if (tab === 'programs') {
        setPrograms(await api.adminGetOfficialTemplates());
        const ex = await api.getExercises();
        setCatalogExercises(Array.isArray(ex) ? ex : []);
      }
      if (tab === 'exercises') setExercises(await api.adminGetExercises());
      if (tab === 'muscles') setMuscles(await api.adminGetMuscleGroups());
      if (tab === 'users') setUsers(await api.adminGetUsers());
    } catch (e) {
      console.error(e);
      alert(e instanceof Error ? e.message : 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  };

  const tabs: { id: Tab; label: string; icon: typeof Users }[] = [
    { id: 'programs', label: 'Авторские программы', icon: BookOpen },
    { id: 'exercises', label: 'Упражнения', icon: Dumbbell },
    { id: 'muscles', label: 'Группы мышц', icon: List },
    { id: 'users', label: 'Пользователи', icon: Users },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Shield className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1>Панель администратора</h1>
            <p className="text-muted-foreground text-sm">Управление каталогом и авторскими программами</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-accent text-sm"
          >
            <LayoutDashboard className="h-4 w-4" />
            К приложению
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-accent"
          >
            Выйти
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Пользователи', key: 'activeUsers' },
          { label: 'Упражнения', key: 'exercises' },
          { label: 'Авторские программы', key: 'officialPrograms' },
        ].map((item) => (
          <div key={item.key} className="bg-card border border-border rounded-xl p-4">
            <div className="text-2xl font-bold text-primary">{stats[item.key] ?? '—'}</div>
            <div className="text-xs text-muted-foreground">{item.label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t.id ? 'bg-primary text-primary-foreground' : 'hover:bg-accent text-muted-foreground'
                }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <p className="text-muted-foreground py-12 text-center">Загрузка…</p>
      ) : (
        <>
          {tab === 'programs' && (
            <ProgramsTab
              programs={programs}
              catalogExercises={catalogExercises}
              programForm={programForm}
              setProgramForm={setProgramForm}
              editingProgram={editingProgram}
              setEditingProgram={setEditingProgram}
              onReload={loadAll}
            />
          )}
          {tab === 'exercises' && <ExercisesTab exercises={exercises} onReload={loadAll} />}
          {tab === 'muscles' && <MusclesTab muscles={muscles} onReload={loadAll} />}
          {tab === 'users' && <UsersTab users={users} onReload={loadAll} />}
        </>
      )}
    </div>
  );
}

function ProgramsTab({
  programs,
  catalogExercises,
  programForm,
  setProgramForm,
  editingProgram,
  setEditingProgram,
  onReload,
}: {
  programs: api.AdminTemplateRow[];
  catalogExercises: api.Exercise[];
  programForm: { name: string; description: string };
  setProgramForm: (v: { name: string; description: string }) => void;
  editingProgram: api.WorkoutTemplate | null;
  setEditingProgram: (v: api.WorkoutTemplate | null) => void;
  onReload: () => void;
}) {
  const [selectedExerciseId, setSelectedExerciseId] = useState('');
  const [reps, setReps] = useState('10');
  const [rest, setRest] = useState('60');

  const startNew = () => {
    setEditingProgram({
      userId: '',
      name: '',
      description: '',
      sets: [],
    });
    setProgramForm({ name: '', description: '' });
  };

  const saveProgram = async () => {
    if (!editingProgram || !programForm.name.trim()) {
      alert('Введите название программы');
      return;
    }
    if (editingProgram.sets.length === 0) {
      alert('Добавьте упражнения');
      return;
    }
    try {
      const payload = {
        id: editingProgram.id,
        userId: Number(editingProgram.userId) || 0,
        name: programForm.name,
        description: programForm.description,
        sets: editingProgram.sets.map((set) => ({
          ...set,
          exerciseId: Number(set.exerciseId),
          orderIndex: set.orderIndex ?? 0,
        })),
      };
      if (editingProgram.id) {
        await api.adminUpdateOfficialTemplate(String(editingProgram.id), payload);
      } else {
        await api.adminCreateOfficialTemplate(payload);
      }
      setEditingProgram(null);
      onReload();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Ошибка сохранения');
    }
  };

  const addExerciseToProgram = () => {
    if (!editingProgram || !selectedExerciseId) return;
    const ex = catalogExercises.find((e) => String(e.id) === selectedExerciseId);
    if (!ex) return;
    setEditingProgram({
      ...editingProgram,
      sets: [
        ...editingProgram.sets,
        {
          exerciseId: String(ex.id),
          exerciseName: ex.name,
          setsPlanned: 1,
          repsPlanned: parseInt(reps, 10) || 10,
          restSec: parseInt(rest, 10) || 60,
          orderIndex: editingProgram.sets.length + 1,
        },
      ],
    });
    setSelectedExerciseId('');
  };

  const loadEdit = async (id: number) => {
    const full = await api.adminGetOfficialTemplate(String(id));
    setEditingProgram(full as api.WorkoutTemplate);
    setProgramForm({ name: full.name, description: full.description || '' });
  };

  return (
    <div className={`grid grid-cols-1 gap-6 ${editingProgram ? 'lg:grid-cols-2' : 'lg:grid-cols-1'}`}>
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="font-semibold">Опубликованные программы</h2>
          <button type="button" onClick={startNew} className="inline-flex items-center gap-1 text-sm px-3 py-1.5 bg-primary text-primary-foreground rounded-lg">
            <Plus className="h-4 w-4" /> Новая
          </button>
        </div>
        <div className="bg-card border border-border rounded-xl overflow-x-auto">
          <table className="min-w-full table-auto text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-2 text-left">Название</th>
                <th className="px-4 py-2 text-left">Упражнения</th>
                <th className="px-4 py-2 text-left">Статус</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {programs.map((p) => (
                <tr key={p.id} className="hover:bg-accent/30">
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-muted-foreground max-w-xs truncate">{p.exercisesSummary}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{p.status}</td>
                  <td className="px-4 py-3 flex flex-wrap gap-2 whitespace-nowrap">
                    <button type="button" onClick={() => loadEdit(p.id)} className="p-1 hover:text-primary" title="Редактировать">
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm(`Снять с публикации «${p.name}»?`)) return;
                        await api.adminDeleteOfficialTemplate(String(p.id));
                        onReload();
                      }}
                      className="p-1 hover:text-destructive"
                      title="Удалить (мягко)"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editingProgram && (
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <h3 className="font-semibold">{editingProgram.id ? 'Редактирование' : 'Новая авторская программа'}</h3>
          <input
            className="w-full px-3 py-2 border border-border rounded-lg bg-input-background"
            placeholder="Название"
            value={programForm.name}
            onChange={(e) => setProgramForm({ ...programForm, name: e.target.value })}
          />
          <textarea
            className="w-full px-3 py-2 border border-border rounded-lg bg-input-background"
            placeholder="Описание"
            rows={2}
            value={programForm.description}
            onChange={(e) => setProgramForm({ ...programForm, description: e.target.value })}
          />
          <div className="flex gap-2 flex-wrap">
            <select
              value={selectedExerciseId}
              onChange={(e) => setSelectedExerciseId(e.target.value)}
              className="flex-1 min-w-[140px] px-3 py-2 border border-border rounded-lg text-sm"
            >
              <option value="">Упражнение</option>
              {catalogExercises.map((ex) => (
                <option key={String(ex.id)} value={String(ex.id)}>
                  {ex.name}
                </option>
              ))}
            </select>
            <input type="number" value={reps} onChange={(e) => setReps(e.target.value)} className="w-20 px-2 py-2 border rounded-lg text-sm" placeholder="Повт." />
            <input type="number" value={rest} onChange={(e) => setRest(e.target.value)} className="w-20 px-2 py-2 border rounded-lg text-sm" placeholder="Отдых" />
            <button type="button" onClick={addExerciseToProgram} className="px-3 py-2 bg-primary text-primary-foreground rounded-lg text-sm">
              Добавить
            </button>
          </div>
          <ul className="space-y-2">
            {editingProgram.sets.map((s, i) => (
              <li key={i} className="flex justify-between text-sm p-2 bg-accent/40 rounded-lg">
                <span>
                  {s.exerciseName || 'Упражнение'} — {s.repsPlanned} повт., отдых {s.restSec}с
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setEditingProgram({
                      ...editingProgram,
                      sets: editingProgram.sets.filter((_, idx) => idx !== i),
                    })
                  }
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <button type="button" onClick={saveProgram} className="flex-1 py-2 bg-primary text-primary-foreground rounded-lg">
              Сохранить
            </button>
            <button type="button" onClick={() => setEditingProgram(null)} className="px-4 py-2 border rounded-lg">
              Отмена
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ExercisesTab({ exercises, onReload }: { exercises: api.AdminExerciseRow[]; onReload: () => void }) {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [groups, setGroups] = useState('');

  const create = async () => {
    if (!name.trim()) return;
    await api.adminCreateExercise({
      name: name.trim(),
      description: desc,
      muscleGroups: groups.split(',').map((g) => g.trim()).filter(Boolean),
    });
    setName('');
    setDesc('');
    setGroups('');
    onReload();
  };

  return (
    <div className="space-y-4">
      <div className="bg-card border border-border rounded-xl p-4 flex flex-wrap gap-2">
        <input className="flex-1 min-w-[120px] px-3 py-2 border rounded-lg" placeholder="Название" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="flex-1 min-w-[120px] px-3 py-2 border rounded-lg" placeholder="Описание" value={desc} onChange={(e) => setDesc(e.target.value)} />
        <input className="flex-1 min-w-[160px] px-3 py-2 border rounded-lg" placeholder="Группы мышц через запятую" value={groups} onChange={(e) => setGroups(e.target.value)} />
        <button type="button" onClick={create} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm">
          Добавить
        </button>
      </div>
      <DataTable
        headers={['Название', 'Группы мышц', 'Тип', 'Статус', '']}
        rows={exercises.map((e) => [
          e.name,
          e.muscleGroups,
          e.isBodyweightLabel,
          e.status,
          <button
            key="del"
            type="button"
            className="text-destructive text-sm"
            onClick={async () => {
              if (confirm(`Удалить «${e.name}»?`)) {
                await api.adminDeleteExercise(String(e.id));
                onReload();
              }
            }}
          >
            Удалить
          </button>,
        ])}
      />
    </div>
  );
}

function MusclesTab({ muscles, onReload }: { muscles: api.AdminMuscleGroupRow[]; onReload: () => void }) {
  const [name, setName] = useState('');
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <input className="flex-1 px-3 py-2 border rounded-lg" placeholder="Название группы" value={name} onChange={(e) => setName(e.target.value)} />
        <button
          type="button"
          onClick={async () => {
            await api.adminCreateMuscleGroup(name);
            setName('');
            onReload();
          }}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-lg"
        >
          Добавить
        </button>
      </div>
      <DataTable
        headers={['Группа мышц', 'Статус', '']}
        rows={muscles.map((m) => [
          m.name,
          m.status,
          m.status === 'Активна' ? (
            <button
              type="button"
              className="text-destructive text-sm"
              onClick={async () => {
                await api.adminDeleteMuscleGroup(String(m.id));
                onReload();
              }}
            >
              Удалить
            </button>
          ) : null,
        ])}
      />
    </div>
  );
}

function UsersTab({ users, onReload }: { users: api.AdminUserRow[]; onReload: () => void }) {
  return (
    <DataTable
      headers={['Email', 'Имя', 'Роль', 'Статус', 'Действия']}
      rows={users.map((u) => [
        u.email,
        u.username,
        u.roleLabel,
        u.status,
        u.role !== 'admin' && u.status === 'Активен' ? (
          <button
            type="button"
            className="text-destructive text-sm"
            onClick={async () => {
              if (confirm(`Деактивировать ${u.email}?`)) {
                await api.adminDeleteUser(String(u.id));
                onReload();
              }
            }}
          >
            Деактивировать
          </button>
        ) : (
          '—'
        ),
      ])}
    />
  );
}

function DataTable({ headers, rows }: { headers: string[]; rows: (string | React.ReactNode)[][] }) {
  return (
    <div className="bg-card border border-border rounded-xl overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-muted/50">
          <tr>
            {headers.map((h) => (
              <th key={h} className="px-4 py-2 text-left font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={headers.length} className="px-4 py-8 text-center text-muted-foreground">
                Нет данных
              </td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr key={i} className="hover:bg-accent/20">
                {row.map((cell, j) => (
                  <td key={j} className="px-4 py-3">
                    {cell}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
