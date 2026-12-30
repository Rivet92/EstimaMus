import { useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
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
import { useAuth } from '@/features/auth/useAuth'
import { profileKey } from '@/features/auth/useProfile'
import { translateRpcError } from '@/lib/rpcErrors'
import { UPDATE_PROFILE_ERROR, updateMyProfile } from './accountApi'
import {
  DISPLAY_NAME_MAX_LENGTH,
  editProfileSchema,
  type EditProfileFormValues,
} from './profileValidation'

interface EditProfileDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentName: string
}

/** Diálogo para cambiar el nombre visible que ven los demás miembros. */
export function EditProfileDialog({ open, onOpenChange, currentName }: EditProfileDialogProps) {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const form = useForm<EditProfileFormValues>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: { displayName: currentName },
  })

  const updateProfileMutation = useMutation({
    mutationFn: (values: EditProfileFormValues) => updateMyProfile(values.displayName),
  })

  const { reset: resetMutation, isPending, isError, error } = updateProfileMutation

  useEffect(() => {
    if (!open) return
    form.reset({ displayName: currentName })
    resetMutation()
  }, [open, form, resetMutation, currentName])

  function closeAndReset() {
    form.reset({ displayName: currentName })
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

  async function onSubmit(values: EditProfileFormValues) {
    try {
      await updateProfileMutation.mutateAsync(values)
      await queryClient.invalidateQueries({ queryKey: profileKey(user?.id) })
      toast.success('Perfil actualizado.')
      closeAndReset()
    } catch {
      // El error queda en la mutación y se muestra traducido dentro del diálogo.
    }
  }

  const submitError = isError ? translateRpcError(error, UPDATE_PROFILE_ERROR) : null

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar perfil</DialogTitle>
          <DialogDescription>
            Cambia el nombre visible que ven los demás miembros de tus salas.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
            <FormField
              control={form.control}
              name="displayName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre visible</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Tu nombre"
                      autoComplete="off"
                      maxLength={DISPLAY_NAME_MAX_LENGTH}
                      disabled={isPending}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>Así te verán los demás miembros de tus salas.</FormDescription>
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
