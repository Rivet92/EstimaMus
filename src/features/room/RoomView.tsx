import { AppHeader } from '@/components/AppHeader'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/features/auth/useAuth'
import { isRpcError, translateRpcError } from '@/lib/rpcErrors'
import { RoomLive } from './components/RoomLive'
import { RoomErrorPage, RoomMessagePage } from './components/RoomPageLayout'
import { useRoom, useRoomItems, useRoomMembers } from './queries'

function LoadingRoomView() {
  return (
    <div className="bg-parchment-texture flex min-h-dvh w-full flex-col overflow-x-hidden">
      <div className="shrink-0 border-b border-gold-dark/15 bg-parchment-light/70">
        <AppHeader className="border-b-0 bg-transparent" />
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2.5 px-4 pb-3 sm:px-6">
          <div className="flex min-w-0 flex-1 basis-56 flex-col gap-2">
            <Skeleton className="h-8 w-56 max-w-full" />
            <Skeleton className="h-4 w-36" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-10 w-40 rounded-lg" />
            <Skeleton className="h-10 w-28 rounded-lg lg:hidden" />
          </div>
        </div>
      </div>

      <div
        role="status"
        aria-label="Cargando la sala"
        className="flex min-h-0 w-full flex-1 flex-col"
      >
        <span className="sr-only">Cargando la sala…</span>
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <div className="hidden flex-col gap-3 border-r border-gold-dark/15 bg-parchment-light/55 p-5 lg:flex lg:w-[21rem] lg:shrink-0 xl:w-[22rem]">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="mt-2 h-6 w-28" />
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
          <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-5 lg:p-6">
            <div className="flex min-h-[20rem] flex-1 flex-col justify-center gap-4 rounded-2xl bg-card/60 p-6 ring-1 ring-gold-dark/15">
              <Skeleton className="h-5 w-28 rounded-full" />
              <Skeleton className="h-8 w-2/3 max-w-sm" />
              <Skeleton className="h-4 w-1/2 max-w-xs" />
              <Skeleton className="h-10 w-full max-w-md rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Carga los datos de la sala y los entrega ya completos a `RoomLive`. */
export function RoomView({ roomId }: { roomId: string }) {
  const { user } = useAuth()
  const userId = user?.id

  const roomQuery = useRoom(roomId)
  const membersQuery = useRoomMembers(roomId)
  const itemsQuery = useRoomItems(roomId)

  const roomNotFound =
    roomQuery.isError && isRpcError(roomQuery.error, 'ROOM_NOT_FOUND')

  if (roomNotFound) {
    return (
      <RoomMessagePage title="Esta sala no está disponible">
        Puede que ya no exista o que tu cuenta ya no tenga acceso a ella. Vuelve a «Mis salas» o
        pide a tu equipo un enlace nuevo.
      </RoomMessagePage>
    )
  }

  const failedQueries = [roomQuery, membersQuery, itemsQuery].filter((query) => query.isError)
  if (failedQueries.length > 0) {
    const retrying = failedQueries.some((query) => query.isFetching)
    const firstError = failedQueries[0]?.error
    return (
      <RoomErrorPage
        title="No se pudieron cargar los datos de la sala"
        message={translateRpcError(
          firstError,
          'Comprueba tu conexión e inténtalo de nuevo. La sala sigue guardada.',
        )}
        onRetry={() => {
          void Promise.allSettled(failedQueries.map((query) => query.refetch()))
        }}
        retrying={retrying}
      />
    )
  }

  if (
    roomQuery.isPending ||
    membersQuery.isPending ||
    itemsQuery.isPending ||
    !roomQuery.data ||
    !membersQuery.data ||
    !itemsQuery.data
  ) {
    return <LoadingRoomView />
  }

  if (!userId) {
    return (
      <RoomErrorPage
        title="No se pudo confirmar tu sesión"
        message="Vuelve a iniciar sesión para entrar en la sala."
      />
    )
  }

  return (
    <RoomLive
      room={roomQuery.data}
      members={membersQuery.data}
      items={itemsQuery.data}
      currentUserId={userId}
      retryingMembership={roomQuery.isFetching || membersQuery.isFetching}
      onRetryMembership={() => {
        void Promise.allSettled([roomQuery.refetch(), membersQuery.refetch()])
      }}
    />
  )
}
