import { useId, useMemo, useState } from 'react'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AppTooltip } from '@/components/AppTooltip'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import type { DeckId } from '@/lib/decks'
import { translateRpcError } from '@/lib/rpcErrors'
import type { Item } from '@/lib/types'
import {
  useCreateItem,
  useDeleteItem,
  useStartItem,
  useUpdateItem,
} from '../mutations'
import { isLiveItemStatus, type RoomSyncState } from '../roomSync'
import type { RoomMember } from '../types'
import { usePostponeItemAction } from '../usePostponeItemAction'
import { ItemForm, type ItemFormSubmitValues, type ItemFormValues } from './ItemForm'
import { ActiveItemSection } from './items/ActiveItemSection'
import { EstimatedItemsSection } from './items/EstimatedItemsSection'
import { PendingItemsSection } from './items/PendingItemsSection'
import { PostponeItemDialog } from './PostponeItemDialog'

export interface RoomItemsPanelProps {
  roomId: string
  deck: DeckId
  items: Item[]
  members: RoomMember[]
  sync: RoomSyncState
  isHost: boolean
  onItemStarted?: () => void
}

function timestamp(value: string | null): number | null {
  if (!value) return null
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? null : time
}

function getStartDisabledReason(sync: RoomSyncState, isHost: boolean): string | null {
  if (!isHost) return null
  if (sync.kind === 'active') return 'Termina o pospone el elemento activo para iniciar otro.'
  if (sync.kind === 'syncing') return 'Actualizando la mesa…'
  return null
}

/** Panel de elementos: alta para cualquier miembro y gestión de pendientes/historial. */
export function RoomItemsPanel({
  roomId,
  deck,
  items,
  members,
  sync,
  isHost,
  onItemStarted,
}: RoomItemsPanelProps) {
  const idBase = useId()
  const addHeadingId = `${idBase}-add`
  const addFormId = `${idBase}-add-form`
  const activeHeadingId = `${idBase}-active`
  const pendingHeadingId = `${idBase}-pending`
  const estimatedHeadingId = `${idBase}-estimated`
  const startHelpId = `${idBase}-start-help`

  const createItem = useCreateItem(roomId)
  const updateItem = useUpdateItem(roomId)
  const deleteItem = useDeleteItem(roomId)
  const startItem = useStartItem(roomId)
  const { postpone, isPending: isPostponing } = usePostponeItemAction(roomId)

  const [startingItemId, setStartingItemId] = useState<string | null>(null)
  const [editingItem, setEditingItem] = useState<Item | null>(null)
  const [deletingItem, setDeletingItem] = useState<Item | null>(null)
  const [postponingItem, setPostponingItem] = useState<Item | null>(null)

  const activeItem = sync.kind === 'active' ? sync.item : null
  const hasLiveItem = items.some((item) => isLiveItemStatus(item.status))
  const showSyncingCard = sync.kind === 'syncing' && hasLiveItem

  const pendingItems = useMemo(
    () =>
      items
        .filter((item) => item.status === 'pending')
        .sort((a, b) => (timestamp(a.created_at) ?? 0) - (timestamp(b.created_at) ?? 0)),
    [items],
  )

  const estimatedItems = useMemo(
    () =>
      items
        .filter((item) => item.status === 'estimated')
        .sort((a, b) => {
          const timeA = timestamp(a.estimated_at)
          const timeB = timestamp(b.estimated_at)
          if (timeA === null && timeB === null) return 0
          if (timeA === null) return 1
          if (timeB === null) return -1
          return timeB - timeA
        }),
    [items],
  )

  const memberNameById = useMemo(
    () => new Map(members.map((member) => [member.userId, member.displayName])),
    [members],
  )

  const startDisabledReason = getStartDisabledReason(sync, isHost)
  const startButtonsDisabled = sync.kind !== 'idle' || startingItemId !== null

  async function handleCreate(values: ItemFormSubmitValues) {
    await createItem.mutateAsync(values)
    toast.success('Elemento añadido.')
  }

  async function handleUpdate(values: ItemFormSubmitValues) {
    if (!editingItem) return
    await updateItem.mutateAsync({ itemId: editingItem.id, ...values })
    toast.success('Elemento actualizado.')
    setEditingItem(null)
  }

  async function handleStart(item: Item) {
    if (startButtonsDisabled) return
    setStartingItemId(item.id)
    try {
      await startItem.mutateAsync({ itemId: item.id })
      toast.success('Votación iniciada.')
      onItemStarted?.()
    } catch (error) {
      toast.error(translateRpcError(error))
    } finally {
      setStartingItemId(null)
    }
  }

  async function handleDeleteConfirm() {
    if (!deletingItem || deleteItem.isPending) return
    try {
      await deleteItem.mutateAsync({ itemId: deletingItem.id })
      toast.success('Elemento eliminado.')
      setDeletingItem(null)
    } catch (error) {
      toast.error(translateRpcError(error))
    }
  }

  function handleEditDialogOpenChange(open: boolean) {
    if (open) return
    if (updateItem.isPending) return
    setEditingItem(null)
  }

  async function handlePostponeConfirm() {
    if (!postponingItem) return
    if (await postpone(postponingItem.id)) setPostponingItem(null)
  }

  const editingValues: ItemFormValues | undefined = editingItem
    ? {
        title: editingItem.title,
        description: editingItem.description ?? '',
      }
    : undefined

  return (
    <div className="flex flex-col gap-3 p-3">
      <section aria-labelledby={addHeadingId} className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id={addHeadingId} className="font-display text-base font-semibold text-ink">
            Añadir elemento
          </h2>
          <AppTooltip content="Añadir elemento" side="right">
            <Button
              type="submit"
              form={addFormId}
              variant="outline"
              size="icon"
              className="size-8 bg-card"
              aria-label="Añadir elemento"
              disabled={createItem.isPending}
              aria-busy={createItem.isPending}
            >
              {createItem.isPending ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <Plus aria-hidden="true" className="size-4" />
              )}
            </Button>
          </AppTooltip>
        </div>
        <ItemForm
          formId={addFormId}
          submitLabel="Añadir elemento"
          pendingLabel="Añadiendo…"
          onSubmit={handleCreate}
          resetOnSuccess
          hideActions
        />
      </section>

      <ActiveItemSection
        headingId={activeHeadingId}
        activeItem={activeItem}
        showSyncingCard={showSyncingCard}
        canManage={isHost}
        busyAction={isPostponing ? 'postpone' : deleteItem.isPending ? 'delete' : null}
        onPostpone={() => {
          if (activeItem) setPostponingItem(activeItem)
        }}
        onEdit={() => {
          if (activeItem) setEditingItem(activeItem)
        }}
        onDelete={() => {
          if (activeItem) setDeletingItem(activeItem)
        }}
      />

      <PendingItemsSection
        headingId={pendingHeadingId}
        startHelpId={startHelpId}
        pendingItems={pendingItems}
        isHost={isHost}
        startDisabledReason={startDisabledReason}
        startButtonsDisabled={startButtonsDisabled}
        startingItemId={startingItemId}
        onStart={(item) => void handleStart(item)}
        onEdit={setEditingItem}
        onDelete={setDeletingItem}
      />

      <EstimatedItemsSection
        roomId={roomId}
        headingId={estimatedHeadingId}
        deck={deck}
        estimatedItems={estimatedItems}
        memberNameById={memberNameById}
      />

      <Dialog open={editingItem !== null} onOpenChange={handleEditDialogOpenChange}>
        {editingItem ? (
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Editar elemento</DialogTitle>
              <DialogDescription>
                Cambia el título o la descripción del elemento.
              </DialogDescription>
            </DialogHeader>
            <ItemForm
              key={editingItem.id}
              initialValues={editingValues}
              submitLabel="Guardar cambios"
              pendingLabel="Guardando…"
              onSubmit={handleUpdate}
              onCancel={() => {
                if (!updateItem.isPending) setEditingItem(null)
              }}
            />
          </DialogContent>
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={deletingItem !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingItem(null)
        }}
        title="¿Borrar este elemento?"
        description={
          deletingItem && deletingItem.status === 'pending'
            ? `Se eliminará “${deletingItem.title}” de la lista de pendientes. Esta acción no se puede deshacer.`
            : `Se eliminará “${deletingItem?.title ?? 'este elemento'}” de la sala junto con sus votos. Esta acción no se puede deshacer.`
        }
        confirmLabel="Borrar"
        pendingLabel="Borrando…"
        isPending={deleteItem.isPending}
        onConfirm={() => {
          void handleDeleteConfirm()
        }}
        icon={<Trash2 aria-hidden="true" />}
        variant="destructive"
      />

      <PostponeItemDialog
        open={postponingItem !== null}
        itemTitle={postponingItem?.title}
        isPending={isPostponing}
        onOpenChange={(open) => {
          if (!open) setPostponingItem(null)
        }}
        onConfirm={() => {
          void handlePostponeConfirm()
        }}
      />
    </div>
  )
}
