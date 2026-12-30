import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { translateRpcError } from '@/lib/rpcErrors'
import { supabase } from '@/lib/supabase'
import { DELETE_ACCOUNT_ERROR, deleteMyAccount } from './accountApi'
import { performAccountDeletion } from './accountActions'

interface DeleteAccountDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Confirmación para eliminar la cuenta y todos los datos personales asociados. */
export function DeleteAccountDialog({ open, onOpenChange }: DeleteAccountDialogProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [isDeleting, setIsDeleting] = useState(false)

  async function handleDelete() {
    if (isDeleting) return
    setIsDeleting(true)

    try {
      await performAccountDeletion({
        deleteAccount: deleteMyAccount,
        clearCache: () => {
          queryClient.clear()
        },
        signOutLocal: () => supabase.auth.signOut({ scope: 'local' }),
        navigateHome: () => {
          navigate('/', { replace: true })
        },
      })
      onOpenChange(false)
      toast.success('Cuenta eliminada.')
    } catch (error) {
      toast.error(translateRpcError(error, DELETE_ACCOUNT_ERROR))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && isDeleting) return
        onOpenChange(nextOpen)
      }}
    >
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar tu cuenta?</AlertDialogTitle>
          <AlertDialogDescription className="space-y-2">
            <span className="block">
              Esta acción es irreversible. Se borrarán tu cuenta y tu perfil.
            </span>
            <span className="block">
              Las salas que alojas en solitario se eliminarán, con sus elementos, votos y
              membresías.
            </span>
            <span className="block">
              Si compartes alguna sala como anfitrión, no se borrará: antes tendrás que transferir
              el rol de anfitrión o eliminar esa sala desde «Mis salas».
            </span>
            <span className="block">
              En las salas de otras personas se eliminará tu membresía. Tus votos se conservarán
              anonimizados para mantener el resultado de las estimaciones, y los elementos que
              creaste o estimaste se conservarán sin tu nombre.
            </span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            className="h-9"
            disabled={isDeleting}
            aria-busy={isDeleting}
            onClick={() => {
              void handleDelete()
            }}
          >
            {isDeleting ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : (
              <Trash2 aria-hidden="true" />
            )}
            {isDeleting ? 'Eliminando…' : 'Eliminar cuenta'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
