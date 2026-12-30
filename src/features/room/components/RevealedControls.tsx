import { useId, useState } from 'react'
import { Check, Loader2, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { getDeck, type DeckCard, type DeckId } from '@/lib/decks'
import { translateRpcError } from '@/lib/rpcErrors'
import { useAcceptEstimate, useNewRound } from '../mutations'
import { formatDeckCardLabel } from '../statsPresentation'
import { usePostponeItemAction } from '../usePostponeItemAction'
import { PostponeItemDialog } from './PostponeItemDialog'

export interface RevealedControlsProps {
  roomId: string
  itemId: string
  deck: DeckId
  suggestion: DeckCard | null
}

/**
 * Controles del anfitrión tras revelar: estimación final, nueva ronda y posponer.
 * Debe montarse con `key={`${itemId}:${round}`}` para reiniciar el selector.
 */
export function RevealedControls({
  roomId,
  itemId,
  deck,
  suggestion,
}: RevealedControlsProps) {
  const idBase = useId()
  const headingId = `${idBase}-heading`
  const selectId = `${idBase}-value`
  const deckDefinition = getDeck(deck)

  const [selectedValue, setSelectedValue] = useState(() => suggestion?.value ?? '')
  const [postponeOpen, setPostponeOpen] = useState(false)

  const acceptEstimate = useAcceptEstimate(roomId)
  const newRound = useNewRound(roomId)
  const { postpone, isPending: isPostponing } = usePostponeItemAction(roomId)
  const anyPending = acceptEstimate.isPending || newRound.isPending || isPostponing

  const selectedCard =
    selectedValue !== ''
      ? deckDefinition.cards.find((card) => card.value === selectedValue) ?? null
      : null

  async function handleAccept() {
    if (selectedCard === null || anyPending) return
    try {
      await acceptEstimate.mutateAsync({ itemId, value: selectedCard.value })
      toast.success(
        `Estimación guardada: ${selectedCard.label}. El elemento ha pasado al historial.`,
      )
    } catch (error) {
      toast.error(translateRpcError(error))
    }
  }

  async function handleNewRound() {
    if (anyPending) return
    try {
      await newRound.mutateAsync({ itemId })
      toast.success('Nueva ronda iniciada.')
    } catch (error) {
      toast.error(translateRpcError(error))
    }
  }

  async function handlePostpone() {
    if (anyPending) return
    if (await postpone(itemId)) setPostponeOpen(false)
  }

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-xl bg-card p-4 text-ink ring-1 ring-gold-dark/25"
    >
      <h3 id={headingId} className="font-display text-lg font-semibold text-ink">
        Cerrar la ronda
      </h3>

      <div className="flex flex-wrap items-end gap-2.5">
        <div className="flex min-w-[13rem] flex-1 flex-col gap-1.5">
          <Label htmlFor={selectId}>Estimación final</Label>
          <Select
            value={selectedValue}
            onValueChange={setSelectedValue}
            disabled={anyPending}
          >
            <SelectTrigger
              id={selectId}
              className="h-11 w-full bg-parchment-light text-ink data-[size=default]:h-11"
              aria-label="Estimación final"
            >
              <SelectValue placeholder="Elige un valor" />
            </SelectTrigger>
            <SelectContent>
              {deckDefinition.cards.map((card) => (
                <SelectItem key={card.value} value={card.value}>
                  {formatDeckCardLabel(card)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          type="button"
          className="h-11 sm:min-w-44"
          disabled={selectedCard === null || anyPending}
          aria-busy={acceptEstimate.isPending}
          onClick={() => {
            void handleAccept()
          }}
        >
          {acceptEstimate.isPending ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : (
            <Check aria-hidden="true" />
          )}
          Aceptar estimación
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-9 bg-parchment-light"
          disabled={anyPending}
          aria-busy={newRound.isPending}
          onClick={() => {
            void handleNewRound()
          }}
        >
          {newRound.isPending ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : (
            <RotateCcw aria-hidden="true" />
          )}
          Nueva ronda
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-9 bg-parchment-light"
          disabled={anyPending}
          onClick={() => setPostponeOpen(true)}
        >
          Posponer
        </Button>
        <p className="text-xs text-ink-soft">
          Los votos de esta ronda se conservarán, pero la siguiente empieza vacía.
        </p>
      </div>

      <PostponeItemDialog
        open={postponeOpen}
        isPending={isPostponing}
        onOpenChange={(open) => {
          if (open) setPostponeOpen(true)
          else if (!isPostponing) setPostponeOpen(false)
        }}
        onConfirm={() => {
          void handlePostpone()
        }}
      />
    </section>
  )
}
