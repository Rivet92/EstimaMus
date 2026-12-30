import { toast } from 'sonner'
import { translateRpcError } from '@/lib/rpcErrors'
import { usePostponeItem } from './mutations'

/**
 * Acción de posponer un elemento con aviso de éxito/error.
 * Devuelve `true` si la mutación se completó.
 */
export function usePostponeItemAction(roomId: string) {
  const postponeItem = usePostponeItem(roomId)

  async function postpone(itemId: string): Promise<boolean> {
    if (postponeItem.isPending) return false
    try {
      await postponeItem.mutateAsync({ itemId })
      toast.success('Elemento pospuesto.')
      return true
    } catch (error) {
      toast.error(translateRpcError(error))
      return false
    }
  }

  return { postpone, isPending: postponeItem.isPending }
}
