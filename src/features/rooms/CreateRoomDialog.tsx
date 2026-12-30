import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { GameCard } from '@/components/GameCard'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { getSuitCssVariables } from '@/lib/cards'
import { DECKS, DECK_IDS, type DeckId } from '@/lib/decks'
import { expectRpcData } from '@/lib/rpc'
import { translateRpcError } from '@/lib/rpcErrors'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { invalidateMyRooms } from './roomKeys'

const createRoomSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Escribe un nombre para la sala.')
    .max(80, 'El nombre no puede superar los 80 caracteres.'),
  deck: z.enum(DECK_IDS, { message: 'Elige un mazo válido.' }),
})

type CreateRoomFormValues = z.infer<typeof createRoomSchema>

const DEFAULT_FORM_VALUES: CreateRoomFormValues = {
  name: '',
  deck: 'fibonacci',
}

const FALLBACK_ERROR = 'No se pudo crear la sala. Inténtalo de nuevo.'

interface CreateRoomDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface DeckOptionProps {
  deckId: DeckId
  selected: boolean
  disabled: boolean
}

function DeckOption({ deckId, selected, disabled }: DeckOptionProps) {
  const deck = DECKS[deckId]
  const inputId = `create-room-deck-${deckId}`

  return (
    <div style={getSuitCssVariables(deck.suit)} className="relative">
      <RadioGroupItem id={inputId} value={deckId} disabled={disabled} className="peer sr-only" />
      <label
        htmlFor={inputId}
        className={cn(
          'flex h-full cursor-pointer flex-col gap-2 rounded-xl border-2 bg-card p-2.5 transition-colors',
          'peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50',
          selected
            ? 'border-suit-main bg-suit-main/5 shadow-sm'
            : 'border-border/45 hover:border-suit-main/60',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <span className="flex items-start justify-between gap-2">
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="font-display text-sm font-semibold text-ink">{deck.label}</span>
            <span className="text-xs leading-snug text-ink-soft">{deck.description}</span>
          </span>
          <span
            aria-hidden="true"
            className={cn(
              'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors',
              selected
                ? 'border-suit-main bg-suit-main text-cream'
                : 'border-border bg-background text-transparent',
            )}
          >
            <Check className="size-3.5" strokeWidth={3} />
          </span>
        </span>
        <GameCard
          deck={deckId}
          suit={deck.suit}
          value={deck.previewCard}
          loading="lazy"
          decoding="async"
          sizes="36px"
          className="mt-auto aspect-[2/3] h-auto w-9 self-start -rotate-3 shadow-sm"
        />
      </label>
    </div>
  )
}

/** Diálogo para crear una sala con nombre y mazo de estimación. */
export function CreateRoomDialog({ open, onOpenChange }: CreateRoomDialogProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const form = useForm<CreateRoomFormValues>({
    resolver: zodResolver(createRoomSchema),
    defaultValues: DEFAULT_FORM_VALUES,
  })

  const createRoomMutation = useMutation({
    mutationFn: (values: CreateRoomFormValues) =>
      expectRpcData(
        supabase.rpc('create_room', {
          p_name: values.name,
          p_deck: values.deck,
        }),
        'CODE_GENERATION_FAILED',
      ),
  })

  const { reset: resetMutation, isPending, isError, error } = createRoomMutation

  useEffect(() => {
    if (!open) return
    form.reset(DEFAULT_FORM_VALUES)
    resetMutation()
  }, [open, form, resetMutation])

  function closeAndReset() {
    form.reset(DEFAULT_FORM_VALUES)
    resetMutation()
    onOpenChange(false)
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      if (isPending) return
      closeAndReset()
      return
    }
    onOpenChange(true)
  }

  async function onSubmit(values: CreateRoomFormValues) {
    try {
      const room = await createRoomMutation.mutateAsync(values)
      void invalidateMyRooms(queryClient)
      toast.success(`Sala «${room.name}» creada.`)
      closeAndReset()
      navigate(`/sala/${room.code}`)
    } catch {
      // El error queda en la mutación y se muestra traducido dentro del diálogo.
    }
  }

  const submitError = isError ? translateRpcError(error, FALLBACK_ERROR) : null

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Crear sala</DialogTitle>
          <DialogDescription>
            Ponle nombre a la mesa y elige el mazo de estimación.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre de la sala</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Sprint 42"
                      autoComplete="off"
                      maxLength={80}
                      disabled={isPending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="deck"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mazo de estimación</FormLabel>
                  <FormControl>
                    <RadioGroup
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isPending}
                      aria-label="Mazo de estimación"
                      className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                    >
                      {DECK_IDS.map((deckId) => (
                        <DeckOption
                          key={deckId}
                          deckId={deckId}
                          selected={field.value === deckId}
                          disabled={isPending}
                        />
                      ))}
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {submitError ? (
              <p
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {submitError}
              </p>
            ) : null}

            <DialogFooter className="mt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isPending}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending} aria-busy={isPending}>
                {isPending ? <Loader2 aria-hidden="true" className="animate-spin" /> : null}
                {isPending ? 'Creando…' : 'Crear sala'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
