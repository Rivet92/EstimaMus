import { RotateCcw } from 'lucide-react'
import { ConfirmDialog } from '@/components/ConfirmDialog'

interface PostponeItemDialogProps {
  open: boolean
  itemTitle?: string
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

/** Confirmación para devolver un elemento a pendientes. */
export function PostponeItemDialog({
  open,
  itemTitle,
  isPending,
  onOpenChange,
  onConfirm,
}: PostponeItemDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="¿Posponer este elemento?"
      description={
        itemTitle ? (
          <>
            «{itemTitle}» volverá a la lista de pendientes y los votos de esta ronda dejarán de
            mostrarse. Al reiniciarlo se iniciará una ronda nueva.
          </>
        ) : (
          <>
            Volverá a la lista de pendientes y los votos de esta ronda dejarán de mostrarse. Al
            reiniciarlo se iniciará una ronda nueva.
          </>
        )
      }
      confirmLabel="Posponer"
      pendingLabel="Posponiendo…"
      isPending={isPending}
      onConfirm={onConfirm}
      icon={<RotateCcw aria-hidden="true" />}
    />
  )
}
