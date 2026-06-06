import { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router';
import { useAuth } from './AuthContext';
import { Dumbbell, Mail, Lock, User as UserIcon, ArrowLeft } from 'lucide-react';
import { Footer } from './Footer';

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('mode') === 'register') {
      setIsRegister(true);
    }
  }, [location.search]);

  const handleSubmit = async (e: React.FormEvent, asAdmin = false) => {
    e.preventDefault();
    setError('');

    try {
      if (isRegister) {
        await register(email, username, password);
        navigate('/onboarding');
      } else {
        await login(email, password);
        const stored = localStorage.getItem('currentUser');
        const role = stored ? JSON.parse(stored)?.role : null;
        if (asAdmin && role !== 'admin') {
          setError('Этот аккаунт не является администратором');
          return;
        }
        navigate(role === 'admin' ? '/admin' : '/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Произошла ошибка');
    }
  };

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
              to="/"
              className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Назад</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/20 px-4 py-12">
        <div className="w-full max-w-md">
          <div className="bg-card rounded-2xl shadow-xl border border-border p-8">
            {/* Logo */}
            <div className="flex justify-center mb-8">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/80 shadow-lg">
                <Dumbbell className="h-10 w-10 text-primary-foreground" />
              </div>
            </div>

            {/* Title */}
            <h1 className="text-center mb-2">
              {isRegister ? 'Создать аккаунт' : 'Добро пожаловать'}
            </h1>
            <p className="text-center text-muted-foreground mb-8">
              {isRegister ? 'Начните отслеживать свой прогресс' : 'Войдите в свой аккаунт'}
            </p>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
                {error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-4">
              <div>
                <label className="block mb-2 text-sm">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="your@email.com"
                    required
                  />
                </div>
              </div>

              {isRegister && (
                <div>
                  <label className="block mb-2 text-sm">Имя пользователя</label>
                  <div className="relative">
                    <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="Ваше имя"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block mb-2 text-sm">Пароль</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
              >
                {isRegister ? 'Зарегистрироваться' : 'Войти'}
              </button>
            </form>

            {/* Toggle */}
            <div className="mt-6 text-center">
              <button
                onClick={() => {
                  setIsRegister(!isRegister);
                  setError('');
                }}
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                {isRegister ? (
                  <>
                    Уже есть аккаунт? <span className="text-primary">Войти</span>
                  </>
                ) : (
                  <>
                    Нет аккаунта? <span className="text-primary">Зарегистрироваться</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {!isRegister && (
            <button
              type="button"
              onClick={async () => {
                setError('');
                try {
                  await login('admin@fittracker.com', 'admin123');
                  navigate('/admin');
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Ошибка входа администратора');
                }
              }}
              className="mt-4 w-full py-3 border-2 border-primary/30 text-primary rounded-lg hover:bg-primary/5 transition-colors text-sm font-medium"
            >
              Вход для администратора
            </button>
          )}

        </div>
      </div>

      <Footer />
    </div>
  );
}
