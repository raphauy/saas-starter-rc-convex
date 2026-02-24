import Link from 'next/link'
import { auth } from '@/lib/auth'
import { getUserRoleAndFirstClient } from '@/services/user-service'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/theme-toggle'
import {
  Users,
  MessageSquare,
  Zap,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react'

export default async function Home() {
  let session = null
  try {
    session = await auth()
  } catch {
    // If JWT error (corrupt cookie), ignore and show as unauthenticated
  }

  let userRole: string | undefined = session?.user?.role
  let firstClientSlug: string | null = null

  if (session?.user?.id) {
    const result = await getUserRoleAndFirstClient(session.user.id)
    userRole = result.role || undefined
    firstClientSlug = result.firstClientSlug
  }

  const dashboardUrl = userRole === 'superadmin'
    ? '/admin'
    : firstClientSlug
      ? `/c/${firstClientSlug}`
      : '/login'

  const appName = process.env.APP_NAME || 'SaaS App'

  return (
    <div className="bg-background relative min-h-screen overflow-hidden">
      {/* Background gradient */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 left-1/2 h-[1000px] w-[1000px] -translate-x-1/2 rounded-full bg-linear-to-br from-primary/20 via-primary/10 to-transparent blur-3xl" />
        <div className="absolute right-0 -bottom-1/2 h-[800px] w-[800px] rounded-full bg-linear-to-tl from-primary/15 via-primary/10 to-transparent blur-3xl" />
      </div>

      {/* Header */}
      <header className="border-border/40 bg-background/80 relative z-10 border-b backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold tracking-tight">{appName}</span>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            {session?.user ? (
              <Button asChild>
                <Link href={dashboardUrl}>
                  Ir al Panel
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <Button asChild>
                <Link href="/login">
                  Iniciar sesión
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10">
        <section className="mx-auto max-w-6xl px-6 py-24 text-center md:py-32">
          <div className="mx-auto max-w-3xl">
            <h1 className="text-foreground mb-6 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
              Gestiona tus comunicaciones de{' '}
              <span className="bg-linear-to-r from-primary via-primary/80 to-primary bg-clip-text text-transparent">
                WhatsApp
              </span>{' '}
              de forma inteligente
            </h1>
            <p className="text-muted-foreground mx-auto mb-10 max-w-2xl text-lg md:text-xl">
              Una plataforma multi-tenant que centraliza la gestión de contactos,
              automatiza las comunicaciones y optimiza la interacción con tus clientes.
            </p>
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Button size="lg" className="h-12 px-8 text-base" asChild>
                <Link href={session?.user ? dashboardUrl : '/login'}>
                  {session?.user ? 'Ir al Panel' : 'Comenzar'}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="h-12 px-8 text-base" asChild>
                <a href="#features">Ver características</a>
              </Button>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="border-border/40 bg-muted/30 border-t py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mb-16 text-center">
              <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                Todo lo que necesitas para gestionar tus clientes
              </h2>
              <p className="text-muted-foreground mx-auto max-w-2xl">
                Un conjunto completo de herramientas para centralizar, automatizar y optimizar
                tus comunicaciones de WhatsApp.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <FeatureCard
                icon={Users}
                title="Gestión de Contactos"
                description="Organiza y segmenta tus contactos. Almacena datos relevantes y mantén el seguimiento de tus relaciones con clientes."
              />
              <FeatureCard
                icon={MessageSquare}
                title="Conversaciones Centralizadas"
                description="Visualiza todas las conversaciones de WhatsApp en un solo lugar con historial completo y estado de mensajes."
              />
              <FeatureCard
                icon={Zap}
                title="Arquitectura Multi-tenant"
                description="Gestiona múltiples clientes y equipos con control de acceso basado en roles y datos aislados."
              />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mb-16 text-center">
              <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">Cómo funciona</h2>
              <p className="text-muted-foreground mx-auto max-w-2xl">
                Conecta tu WhatsApp y comienza a gestionar tus comunicaciones en minutos.
              </p>
            </div>

            <div className="grid gap-8 md:grid-cols-3">
              <StepCard
                number="01"
                title="Conecta WhatsApp"
                description="Escanea el código QR para vincular tu número de WhatsApp con la plataforma."
              />
              <StepCard
                number="02"
                title="Importa contactos"
                description="Carga tu base de datos de contactos y organízalos para tu negocio."
              />
              <StepCard
                number="03"
                title="Comunica y crece"
                description="Envía mensajes, haz seguimiento de conversaciones y haz crecer tus relaciones con clientes."
              />
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="border-border/40 bg-muted/30 border-t py-24">
          <div className="mx-auto max-w-6xl px-6 text-center">
            <div className="mx-auto max-w-2xl">
              <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                ¿Listo para optimizar tu comunicación?
              </h2>
              <p className="text-muted-foreground mb-8">
                Comienza a gestionar tus contactos de WhatsApp de forma profesional hoy.
              </p>
              <Button size="lg" className="h-12 px-8 text-base" asChild>
                <Link href={session?.user ? dashboardUrl : '/login'}>
                  {session?.user ? 'Ir al Panel' : 'Acceder a la plataforma'}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-border/40 relative z-10 border-t py-8">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <div className="flex items-center gap-2">
              <span className="font-semibold">{appName}</span>
            </div>
            <p className="text-muted-foreground text-sm">
              {new Date().getFullYear()} {appName}. Todos los derechos reservados.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
}) {
  return (
    <div className="group border-border/60 bg-card hover:border-border relative overflow-hidden rounded-xl border p-6 transition-all hover:shadow-lg">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mb-2 text-lg font-semibold">{title}</h3>
      <p className="text-muted-foreground text-sm">{description}</p>
    </div>
  )
}

function StepCard({
  number,
  title,
  description,
}: {
  number: string
  title: string
  description: string
}) {
  return (
    <div className="relative text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary text-2xl font-bold text-primary-foreground">
        {number}
      </div>
      <h3 className="mb-2 text-lg font-semibold">{title}</h3>
      <p className="text-muted-foreground text-sm">{description}</p>
      <div className="mt-4 flex justify-center">
        <CheckCircle2 className="h-5 w-5 text-green-500" />
      </div>
    </div>
  )
}
