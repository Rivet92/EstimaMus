import { useParams } from 'react-router'
import { LoadingScreen } from '@/components/LoadingScreen'
import { useAuth } from '@/features/auth/useAuth'
import { normalizeRoomCode } from '@/lib/roomCode'
import { usePageMeta } from '@/lib/usePageMeta'
import { isRpcError, translateRpcError } from '@/lib/rpcErrors'
import { RoomErrorPage, RoomMessagePage } from './components/RoomPageLayout'
import { useJoinRoom } from './queries'
import { RoomView } from './RoomView'

function RoomNotFound({ code }: { code: string }) {
  return (
    <RoomMessagePage title="Sala no encontrada">
      No existe ninguna sala con el código{' '}
      <span className="font-mono font-semibold tracking-wider text-ink">
        {code || '—'}
      </span>
      . Revisa que el enlace esté completo o pide a tu equipo un enlace nuevo.
    </RoomMessagePage>
  )
}

/** Página de sala: une a la persona autenticada por código y monta la vista de la sala. */
export function RoomPage() {
  usePageMeta({ title: 'Sala · EstimaMus', noindex: true })
  const { code } = useParams<{ code: string }>()
  const normalizedCode = normalizeRoomCode(code ?? '')
  const { user } = useAuth()
  const { data: joinedRoom, error, isError, isFetching, isPending, refetch } = useJoinRoom(
    normalizedCode,
    user?.id,
  )

  if (!normalizedCode) {
    return <RoomNotFound code={normalizedCode} />
  }

  if (isError) {
    if (isRpcError(error, 'ROOM_NOT_FOUND')) {
      return <RoomNotFound code={normalizedCode} />
    }
    return (
      <RoomErrorPage
        title="No se pudo acceder a la sala"
        message={translateRpcError(
          error,
          'Comprueba tu conexión e inténtalo de nuevo. La sala no se ha modificado.',
        )}
        onRetry={() => {
          void refetch()
        }}
        retrying={isFetching}
      />
    )
  }

  if (isPending || !joinedRoom) {
    return <LoadingScreen message="Entrando en la sala…" />
  }

  return <RoomView key={joinedRoom.id} roomId={joinedRoom.id} />
}
