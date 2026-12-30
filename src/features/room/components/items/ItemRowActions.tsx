import { Loader2, Pencil, Trash2 } from 'lucide-react'
import { AppTooltip } from '@/components/AppTooltip'
import { Button } from '@/components/ui/button'

interface ItemRowActionsProps {
  itemTitle: string
  onEdit: () => void
  onDelete: () => void
  disabled?: boolean
  deleting?: boolean
  deleteLabel?: string
}

/** Botones de editar y borrar de una fila de elemento. */
export function ItemRowActions({
  itemTitle,
  onEdit,
  onDelete,
  disabled = false,
  deleting = false,
  deleteLabel = 'Eliminar',
}: ItemRowActionsProps) {
  return (
    <>
      <AppTooltip content="Editar">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8 bg-card"
          aria-label={`Editar ${itemTitle}`}
          disabled={disabled}
          onClick={onEdit}
        >
          <Pencil aria-hidden="true" className="size-3.5" />
        </Button>
      </AppTooltip>
      <AppTooltip content={deleteLabel}>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8 bg-card text-destructive hover:bg-destructive/10 hover:text-destructive"
          aria-label={`${deleteLabel} ${itemTitle}`}
          disabled={disabled}
          onClick={onDelete}
        >
          {deleting ? (
            <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
          ) : (
            <Trash2 aria-hidden="true" className="size-3.5" />
          )}
        </Button>
      </AppTooltip>
    </>
  )
}
