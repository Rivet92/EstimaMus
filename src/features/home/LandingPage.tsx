import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Eye, Plus, Users } from 'lucide-react'
import { Brand } from '@/components/Brand'
import { GameCard } from '@/components/GameCard'
import { Button } from '@/components/ui/button'
import { AppearanceMenu } from '@/features/appearance/AppearanceMenu'
import { useAppearance } from '@/features/appearance/useAppearance'
import { LegalFooter } from '@/features/legal/LegalFooter'
import { getSuitCssVariables, type Suit } from '@/lib/cards'
import { getDeckBySuit } from '@/lib/decks'
import { usePageMeta } from '@/lib/usePageMeta'

interface FanCard {
  suit: Suit
  value: string
}

type FanCardStyle = CSSProperties & {
  '--fan-offset': string
  '--fan-rot': string
  '--fan-depth': string
}

const LIGHT_FAN_CARDS: readonly FanCard[] = [
  { suit: 'oros', value: '5' },
  { suit: 'oros', value: '13' },
  { suit: 'oros', value: '34' },
  { suit: 'oros', value: '?' },
  { suit: 'oros', value: 'coffee' },
]

const DARK_FAN_CARDS: readonly FanCard[] = [
  { suit: 'espadas', value: '8' },
  { suit: 'espadas', value: '16' },
  { suit: 'espadas', value: '64' },
  { suit: 'espadas', value: '?' },
  { suit: 'espadas', value: 'coffee' },
]

const FAN_LABELS: Record<Suit, string> = {
  oros: 'Abanico de cartas de oros: 5, 13, 34, interrogante y pausa para el café',
  espadas: 'Abanico de cartas de espadas: 8, 16, 64, interrogante y pausa para el café',
  copas: 'Abanico de cartas de copas',
  bastos: 'Abanico de cartas de bastos',
}

const FAN_CENTER = (LIGHT_FAN_CARDS.length - 1) / 2

const STEPS = [
  {
    number: '1',
    title: 'Crea la sala',
    description:
      'Elige un nombre y el mazo de estimación. Comparte el enlace con tu equipo.',
    icon: Plus,
  },
  {
    number: '2',
    title: 'Tus invitados entran y votan',
    description:
      'Cada persona elige su carta a escondidas. Nadie ve los votos ajenos hasta el revelado.',
    icon: Users,
  },
  {
    number: '3',
    title: 'Revelad las cartas y guardad la estimación',
    description:
      'Cuando todos hayan votado, revelad la mano y aceptad el valor que mejor represente el esfuerzo.',
    icon: Eye,
  },
] as const

/** Portada pública de EstimaMus para visitantes sin sesión. */
export function LandingPage() {
  const { resolvedTheme } = useAppearance()
  const isDark = resolvedTheme === 'dark'
  const tableSuit: Suit = isDark ? 'espadas' : 'oros'
  const fanCards = isDark ? DARK_FAN_CARDS : LIGHT_FAN_CARDS

  usePageMeta({
    title: 'EstimaMus — Planning poker con baraja española',
    description:
      'Planning poker en español con baraja española: cuatro mazos, votación en tiempo real y estadísticas al revelar.',
  })
  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-hidden">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
        <Link to="/" className="focus-ring rounded-md" aria-label="EstimaMus, portada">
          <Brand size="md" />
        </Link>
        <div className="flex items-center gap-2">
          <AppearanceMenu />
          <Button asChild variant="ghost" size="sm" className="h-8 px-3">
            <Link to="/login">Entrar</Link>
          </Button>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pt-4 pb-14 sm:px-6 sm:pt-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:px-8 lg:pt-12 lg:pb-20">
          <div className="flex flex-col items-start gap-6">
            <h1 className="font-display text-4xl leading-[1.08] font-semibold tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Estimad en equipo,
              <br className="hidden sm:block" /> sin ruido.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
              EstimaMus convierte vuestra próxima reunión de estimación en una mesa tranquila: cada
              persona elige su carta del mazo de la sala, las dudas salen a la luz y la decisión
              queda guardada.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="h-11 px-5 text-base">
                <Link to="/login">
                  Entrar y crear una sala
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-11 bg-card px-5 text-base">
                <a href="#como-funciona">Ver cómo funciona</a>
              </Button>
            </div>

            <p className="text-xs text-ink-soft">
              Acceso con Google o GitHub, sin contraseñas ni registros interminables.
            </p>
          </div>

          <div
            style={getSuitCssVariables(tableSuit)}
            className="suit-table relative overflow-hidden p-5 sm:p-8"
          >
            <div className="landing-fan-frame">
              <div role="img" aria-label={FAN_LABELS[tableSuit]} className="landing-fan">
                {fanCards.map((card, index) => {
                  const offset = index - FAN_CENTER
                  const style: FanCardStyle = {
                    '--fan-offset': String(offset),
                    '--fan-rot': `${(offset * 8).toFixed(2)}deg`,
                    '--fan-depth': (offset * offset).toFixed(3),
                    zIndex: fanCards.length - Math.floor(Math.abs(offset)),
                  }

                  return (
                    <GameCard
                      key={card.value}
                      deck={getDeckBySuit(card.suit).id}
                      suit={card.suit}
                      value={card.value}
                      decorative
                      forceIllustrated
                      loading="eager"
                      decoding="async"
                      sizes="(min-width: 1024px) 124px, (min-width: 640px) 112px, 76px"
                      style={style}
                      className="landing-fan-card h-auto shadow-[0_18px_28px_-16px_rgb(0_0_0/0.7)]"
                    />
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        <section
          id="como-funciona"
          aria-labelledby="como-funciona-title"
          className="border-y border-gold-dark/15 bg-parchment-light/55"
        >
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
            <div className="flex flex-col gap-2">
              <h2
                id="como-funciona-title"
                className="font-display text-3xl font-semibold text-ink sm:text-4xl"
              >
                Tres pasos y la estimación lista
              </h2>
              <p className="max-w-2xl text-ink-soft">
                Sin cronómetros ni prisas: una mesa clara para hablar de esfuerzo, acordar un número
                y seguir adelante.
              </p>
            </div>

            <ol className="grid gap-4 md:grid-cols-3">
              {STEPS.map((step) => {
                const Icon = step.icon
                return (
                  <li
                    key={step.number}
                    className="flex flex-col gap-3 rounded-2xl border border-gold-dark/20 bg-card/80 p-5 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-suit-bg font-display text-base font-semibold text-cream ring-2 ring-gold/60 dark:bg-gold-pale dark:text-gold-light">
                        {step.number}
                      </span>
                      <Icon aria-hidden="true" className="size-5 text-gold-dark" />
                    </div>
                    <h3 className="font-display text-xl font-semibold text-ink">{step.title}</h3>
                    <p className="text-sm leading-relaxed text-ink-soft">{step.description}</p>
                  </li>
                )
              })}
            </ol>
          </div>
        </section>

        <section className="mx-auto flex w-full max-w-6xl flex-col items-center gap-4 px-4 py-14 text-center sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
            ¿Preparáis la próxima reunión?
          </h2>
          <p className="max-w-xl text-ink-soft">
            Crea una sala, comparte el enlace y empezad a estimar con las cartas sobre la mesa.
          </p>
          <Button asChild size="lg" className="mt-1 h-11 px-5 text-base">
            <Link to="/login">
              Entrar y crear una sala
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </section>
      </main>

      <LegalFooter />
    </div>
  )
}
