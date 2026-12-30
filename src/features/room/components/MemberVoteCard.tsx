import { Check, CircleSlash, Crown, Loader2, UserMinus, X } from 'lucide-react'
import { AppTooltip } from '@/components/AppTooltip'
import { GameCard } from '@/components/GameCard'
import { Button } from '@/components/ui/button'
import type { Suit } from '@/lib/cards'
import type { DeckId, DeckVoteValue } from '@/lib/decks'
import { cn } from '@/lib/utils'
import type { RoomMember } from '../types'

/**
 * Estado del voto de una persona en la mesa.
 * En `voting` solo existe el booleano `hasVoted`: es imposible renderizar el
 * valor de un voto antes de revelar las cartas.
 */
export type MemberVoteCardState =
  | { phase: 'loading' }
  | { phase: 'unavailable' }
  | { phase: 'voting'; hasVoted: boolean }
  | { phase: 'revealed'; vote: DeckVoteValue | null }

type PendingVoteCardState = Exclude<MemberVoteCardState, { phase: 'revealed' }>

export interface MemberVoteCardProps {
  member: RoomMember
  isCurrentUser: boolean
  isOnline: boolean
  deck: DeckId
  suit: Suit
  state: MemberVoteCardState
  onRemove?: () => void
}

function VoteVisual({ state }: { state: PendingVoteCardState }) {
  if (state.phase === 'loading') {
    return (
      <span className="flex w-8 justify-center text-ink-soft">
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
        <span className="sr-only">Cargando voto…</span>
      </span>
    )
  }

  if (state.phase === 'unavailable') {
    return (
      <AppTooltip content="Sin datos">
        <span className="flex w-8 justify-center text-ink-soft">
          <CircleSlash aria-hidden="true" className="size-4" />
          <span className="sr-only">Sin datos</span>
        </span>
      </AppTooltip>
    )
  }

  if (!state.hasVoted) {
    return (
      <AppTooltip content="Pensando…">
        <span className="flex w-8 justify-center text-gold-dark">
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          <span className="sr-only">Pensando…</span>
        </span>
      </AppTooltip>
    )
  }

  return (
    <AppTooltip content="Voto emitido">
      <span
        role="img"
        aria-label="Voto emitido"
        className="flex w-8 justify-center text-success-ink"
      >
        <Check aria-hidden="true" className="size-4" strokeWidth={3} />
      </span>
    </AppTooltip>
  )
}

function RevealedVoteContent({
  deck,
  suit,
  vote,
}: {
  deck: DeckId
  suit: Suit
  vote: DeckVoteValue | null
}) {
  if (vote === null) {
    return (
      <div className="flex aspect-[2/3] w-20 flex-col items-center justify-center gap-1 rounded-lg bg-muted/40 text-center text-xs font-medium text-ink-soft sm:w-24">
        <X aria-hidden="true" className="size-5 text-destructive" />
        <span>Sin voto</span>
      </div>
    )
  }

  return (
    <GameCard
      deck={deck}
      suit={suit}
      value={vote}
      loading="lazy"
      decoding="async"
      sizes="(min-width: 640px) 96px, 80px"
      className="card-reveal aspect-[2/3] w-20 object-cover shadow-md sm:w-24"
    />
  )
}

function RevealedVoteTile({
  member,
  isCurrentUser,
  deck,
  suit,
  vote,
}: {
  member: RoomMember
  isCurrentUser: boolean
  deck: DeckId
  suit: Suit
  vote: DeckVoteValue | null
}) {
  return (
    <li className="flex flex-col items-center gap-2 text-ink">
      <RevealedVoteContent deck={deck} suit={suit} vote={vote} />
      <span
        className={cn(
          'inline-flex max-w-full items-center justify-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ring-1',
          isCurrentUser
            ? 'bg-gold-pale text-ink ring-gold-dark/60'
            : 'bg-suit-bg text-cream ring-gold/60',
        )}
      >
        {member.role === 'host' ? (
          <AppTooltip content="Anfitrión">
            <span role="img" aria-label="Anfitrión" className="shrink-0">
              <Crown aria-hidden="true" className="size-3" strokeWidth={2.5} />
            </span>
          </AppTooltip>
        ) : null}
        <span className="truncate">{member.displayName}</span>
      </span>
    </li>
  )
}

/** Voto revelado de una cuenta eliminada: se muestra sin identidad. */
export function AnonymousVoteTile({
  deck,
  suit,
  vote,
}: {
  deck: DeckId
  suit: Suit
  vote: DeckVoteValue | null
}) {
  return (
    <li className="flex flex-col items-center gap-2 text-ink">
      <RevealedVoteContent deck={deck} suit={suit} vote={vote} />
      <AppTooltip content="Voto de una cuenta eliminada">
        <span className="inline-flex max-w-full items-center justify-center rounded-full bg-muted px-3 py-1 text-xs font-semibold text-ink-soft ring-1 ring-gold-dark/25">
          <span className="truncate">Anónimo</span>
        </span>
      </AppTooltip>
    </li>
  )
}

/** Tarjeta compacta de un miembro con su presencia, rol y estado de voto. */
export function MemberVoteCard({
  member,
  isCurrentUser,
  isOnline,
  deck,
  suit,
  state,
  onRemove,
}: MemberVoteCardProps) {
  if (state.phase === 'revealed') {
    return (
      <RevealedVoteTile
        member={member}
        isCurrentUser={isCurrentUser}
        deck={deck}
        suit={suit}
        vote={state.vote}
      />
    )
  }

  const onlineLabel = isOnline ? 'En línea' : 'Sin conexión'
  const statusLabel =
    member.role === 'host' ? `Anfitrión · ${onlineLabel}` : onlineLabel

  return (
    <li
      className={cn(
        'flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 ring-1',
        isCurrentUser
          ? 'bg-gold-pale text-ink shadow-sm ring-gold-dark/50'
          : 'bg-card text-ink ring-gold-dark/20',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        {member.role === 'host' ? (
          <AppTooltip content={statusLabel}>
            <span
              role="img"
              aria-label={statusLabel}
              className={cn(
                'flex size-3.5 shrink-0 items-center justify-center',
                isOnline ? 'text-success' : 'text-ink-soft/45',
              )}
            >
              <Crown aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
            </span>
          </AppTooltip>
        ) : (
          <AppTooltip content={statusLabel}>
            <span
              role="img"
              aria-label={statusLabel}
              className={cn(
                'size-2 shrink-0 rounded-full',
                isOnline ? 'bg-success' : 'bg-ink-soft/40',
              )}
            />
          </AppTooltip>
        )}
        <span className="min-w-0 truncate text-sm font-semibold text-ink">
          {member.displayName}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {onRemove ? (
          <AppTooltip content="Expulsar de la sala">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 text-ink-soft hover:bg-destructive/10 hover:text-destructive"
              aria-label={`Expulsar a ${member.displayName} de la sala`}
              onClick={onRemove}
            >
              <UserMinus aria-hidden="true" className="size-3.5" />
            </Button>
          </AppTooltip>
        ) : null}
        <VoteVisual state={state} />
      </div>
    </li>
  )
}
