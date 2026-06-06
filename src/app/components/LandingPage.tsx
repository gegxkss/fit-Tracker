import { Link } from 'react-router';
import {
  Dumbbell,
  TrendingUp,
  Target,
  Calendar,
  BarChart3,
  Book,
  Award,
  Users,
  Zap,
  Check,
  ArrowRight
} from 'lucide-react';
import { Footer } from './Footer';

export function LandingPage() {
  const features = [
    {
      icon: Dumbbell,
      title: 'Учет тренировок',
      description: 'Записывайте каждый подход с весом, повторениями и отдыхом. Ведите детальный дневник.',
    },
    {
      icon: Calendar,
      title: 'Программы тренировок',
      description: 'Создавайте собственные программы или используйте готовые шаблоны для достижения целей.',
    },
    {
      icon: TrendingUp,
      title: 'Отслеживание прогресса',
      description: 'Фиксируйте вес, замеры тела и визуализируйте динамику на графиках.',
    },
    {
      icon: Book,
      title: 'База упражнений',
      description: 'Обширная библиотека упражнений с описаниями и указанием целевых мышц.',
    },
    {
      icon: BarChart3,
      title: 'Аналитика',
      description: 'Подробная статистика по каждому упражнению и общий прогресс.',
    },
    {
      icon: Target,
      title: 'Персональные цели',
      description: 'Ставьте цели по весу, калориям и отслеживайте прогресс их достижения.',
    },
  ];

  const benefits = [
    'Полностью бесплатно',
    'Простой интерфейс',
    'Детальная статистика',
    'График прогресса',
    'История тренировок',
  ];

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

            <nav className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-muted-foreground hover:text-foreground transition-colors">
                Возможности
              </a>
              <a href="#benefits" className="text-muted-foreground hover:text-foreground transition-colors">
                Преимущества
              </a>
              <Link to="/login?mode=register" className="text-muted-foreground hover:text-foreground transition-colors">
                Упражнения
              </Link>
            </nav>

            <Link
              to="/login"
              className="px-6 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
            >
              Войти
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-background to-accent/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 sm:py-32">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
                Достижение целей <span className="text-primary">с FitTracker</span>
              </h1>

              <p className="text-lg sm:text-xl text-muted-foreground mb-8">
                Система учета тренировок для улучшения результатов.
                Отслеживайте прогресс, создавайте программы тренировок и достигайте целей быстрее.
              </p>

              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-lg"
                >
                  Начать
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 border border-border rounded-lg hover:bg-accent transition-colors text-lg"
                >
                  Узнать больше
                </a>
              </div>

              <div className="mt-8 flex items-center gap-8">
                <div>
                  <div className="text-3xl font-bold text-primary">10+</div>
                  <div className="text-sm text-muted-foreground">Упражнений</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-primary">Полностью</div>
                  <div className="text-sm text-muted-foreground">Бесплатно</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-primary">Море</div>
                  <div className="text-sm text-muted-foreground">Возможностей</div>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="relative bg-card border border-border rounded-2xl shadow-2xl overflow-hidden">
                <div className="aspect-[4/3] bg-gradient-to-br from-primary/20 via-orange-500/20 to-red-500/20 flex items-center justify-center p-8">
                  <div className="w-full space-y-4">
                    {/* Mock Dashboard Cards */}
                    <div className="bg-background/90 backdrop-blur rounded-xl p-4 border border-border">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                          <TrendingUp className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <div className="text-sm text-muted-foreground">Прогресс</div>
                          <div className="text-xl font-bold">+5.2 кг</div>
                        </div>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full w-3/4 bg-gradient-to-r from-primary to-orange-500"></div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-background/90 backdrop-blur rounded-xl p-4 border border-border">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/10 mb-2">
                          <Dumbbell className="h-4 w-4 text-orange-500" />
                        </div>
                        <div className="text-2xl font-bold mb-1">24</div>
                        <div className="text-xs text-muted-foreground">Тренировок</div>
                      </div>
                      <div className="bg-background/90 backdrop-blur rounded-xl p-4 border border-border">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-500/10 mb-2">
                          <Target className="h-4 w-4 text-green-500" />
                        </div>
                        <div className="text-2xl font-bold mb-1">78%</div>
                        <div className="text-xs text-muted-foreground">К цели</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Decorative elements */}
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-primary/20 rounded-full blur-3xl"></div>
              <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-orange-500/20 rounded-full blur-3xl"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Gallery Section */}
      <section id="gallery" className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              'https://ss.sport-express.ru/userfiles/materials/182/1827628/volga.jpg',
              'https://images.unsplash.com/photo-1549576490-b0b4831ef60a?auto=format&fit=crop&w=1200&q=80',
              'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1200&q=80',
            ].map((src, idx) => (
              <div key={idx} className="overflow-hidden rounded-xl bg-card border border-border">
                <img
                  src={src}
                  alt={`Gallery image ${idx + 1}`}
                  loading="lazy"
                  className="w-full h-56 sm:h-64 lg:h-48 object-cover transform hover:scale-105 transition-transform duration-300"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Все для эффективных тренировок
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Мощные инструменты для отслеживания прогресса и достижения ваших фитнес-целей
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="bg-card border border-border rounded-xl p-6 hover:border-primary transition-colors group"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 group-hover:bg-primary/20 transition-colors mb-4">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="py-20 sm:py-32 bg-accent/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold mb-6">
                Почему выбирают FitTracker?
              </h2>
              <p className="text-lg text-muted-foreground mb-8">
                Мы создали самый удобный инструмент для тех, кто серьезно относится к своим тренировкам и хочет видеть реальный прогресс.
              </p>

              <div className="space-y-4">
                {benefits.map((benefit, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10">
                      <Check className="h-4 w-4 text-primary" />
                    </div>
                    <span className="text-lg">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 mb-4">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div className="text-3xl font-bold mb-2">100</div>
                <p className="text-muted-foreground">Активных пользователей</p>
              </div>

              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500/10 mb-4">
                  <Award className="h-6 w-6 text-orange-500" />
                </div>
                <div className="text-3xl font-bold mb-2">10</div>
                <p className="text-muted-foreground">Тренировок записано</p>
              </div>

              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-500/10 mb-4">
                  <TrendingUp className="h-6 w-6 text-green-500" />
                </div>
                <div className="text-3xl font-bold mb-2">95%</div>
                <p className="text-muted-foreground">Видят прогресс</p>
              </div>

              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/10 mb-4">
                  <Zap className="h-6 w-6 text-purple-500" />
                </div>
                <div className="text-3xl font-bold mb-2">24/7</div>
                <p className="text-muted-foreground">Доступ к системе</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden bg-gradient-to-br from-primary via-primary to-orange-500 rounded-3xl p-12 sm:p-16 text-center">
            <div className="relative z-10">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6">
                Готовы начать свой путь к цели?
              </h2>
              <p className="text-lg sm:text-xl text-white/90 mb-8 max-w-2xl mx-auto">
                Присоединяйтесь к спортсменам, которые уже достигают результатов с FitTracker
              </p>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-8 py-4 bg-white text-primary rounded-lg hover:bg-white/90 transition-colors text-lg font-medium"
              >
                Присоединиться
                <ArrowRight className="h-5 w-5" />
              </Link>
            </div>

            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
