import { useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { invalidateRoom } from '@/features/room/roomKeys'
import { DECKS, DECK_IDS } from '@/lib/decks'
import { expectRpcData } from '@/lib/rpc'
import { translateRpcError } from '@/lib/rpcErrors'
import { supabase } from '@/lib/supabase'
import type { MyRoomSummary } from './myRooms'
import { invalidateMyRooms } from './roomKeys'

const editRoomSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Escribe un nombre para la sala.')
    .max(80, 'El nombre no puede superar los 80 caracteres.'),
  deck: z.enum(DECK_IDS, { message: 'Elige un mazo válido.' }),
})

type EditRoomFormValues = z.infer<typeof editRoomSchema>

const FALLBACK_ERROR = 'No se pudo actualizar la sala. Inténtalo de nuevo.'

interface EditRoomDialogProps {
  room: MyRoomSummary
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Diálogo para editar el nombre y el mazo de una sala sin entrar en ella. */
export function EditRoomDialog({ room, open, onOpenChange }: EditRoomDialogProps) {
  const queryClient = useQueryClient()
  const deckLocked = room.itemCount > 0

  const form = useForm<EditRoomFormValues>({
    resolver: zodResolver(editRoomSchema),
    defaultValues: { name: room.name, deck: room.deck },
  })

  const updateRoomMutation = useMutation({
    mutationFn: (values: EditRoomFormValues) =>
      expectRpcData(
        supabase.rpc('update_room', {
          p_room_id: room.id,
          p_name: values.name,
          p_deck: values.deck,
        }),
        'ROOM_NOT_FOUND',
      ),
  })

  const { reset: resetMutation, isPending, isError, error } = updateRoomMutation

  useEffect(() => {
    if (!open) return
    form.reset({ name: room.name, deck: room.deck })
    resetMutation()
  }, [open, form, resetMutation, room.name, room.deck])

  function closeAndReset() {
    form.reset({ name: room.name, deck: room.deck })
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

  async function onSubmit(values: EditRoomFormValues) {
    try {
      await updateRoomMutation.mutateAsync(values)
      void invalidateMyRooms(queryClient)
      void invalidateRoom(queryClient, room.id)
      toast.success('Sala actualizada.')
      closeAndReset()
    } catch {
      // El error queda en la mutación y se muestra traducido dentro del diálogo.
    }
  }

  const submitError = isError ? translateRpcError(error, FALLBACK_ERROR) : null

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar sala</DialogTitle>
          <DialogDescription>
            Cambia el nombre de la sala o su mazo de estimación.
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
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isPending || deckLocked}
                  >
                    <FormControl>
                      <SelectTrigger className="h-9 w-full data-[size=default]:h-9">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {DECK_IDS.map((deckId) => (
                        <SelectItem key={deckId} value={deckId}>
                          {DECKS[deckId].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    {deckLocked
                      ? 'No se puede cambiar el mazo porque la sala ya tiene elementos.'
                      : 'Cambiar el mazo actualizará el color y las cartas de la sala.'}
                  </FormDescription>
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
                {isPending ? 'Guardando…' : 'Guardar cambios'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
