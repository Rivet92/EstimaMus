import { lazy, Suspense, useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Funnel,
  Plus,
  Search,
  SearchX,
} from 'lucide-react'
import { AppHeader } from '@/components/AppHeader'
import { AppTooltip } from '@/components/AppTooltip'
import { ErrorState } from '@/components/ErrorState'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/features/auth/useAuth'
import { CARD_BACK_PATH, CARD_IMAGE_HEIGHT, CARD_IMAGE_WIDTH } from '@/lib/cards'
import { DECKS, DECK_IDS, isDeckId, type DeckId } from '@/lib/decks'
import { RoomCard } from './RoomCard'

const CreateRoomDialog = lazy(() =>
  import('./CreateRoomDialog').then((module) => ({ default: module.CreateRoomDialog })),
)
import {
  filterMyRooms,
  paginateMyRooms,
  MY_ROOMS_PAGE_SIZE,
} from './myRoomsFilters'
import { useMyRooms } from './useMyRooms'

const SKELETON_CARDS = Array.from({ length: MY_ROOMS_PAGE_SIZE }, (_, index) => index)

/** Panel «Mis salas» del usuario autenticado. */
export function RoomsDashboard() {
  const { user } = useAuth()
  const { data: rooms, isLoading, isError, isFetching, refetch } = useMyRooms(user?.id)
  const [createOpen, setCreateOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [deckFilter, setDeckFilter] = useState<DeckId | ''>('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)

  const hasFilters =
    searchQuery.trim() !== '' || deckFilter !== '' || fromDate !== '' || toDate !== ''
  const filteredRooms = useMemo(
    () =>
      filterMyRooms(rooms ?? [], {
        query: searchQuery,
        deck: deckFilter,
        fromDate,
        toDate,
      }),
    [rooms, searchQuery, deckFilter, fromDate, toDate],
  )
  const roomsPage = useMemo(() => paginateMyRooms(filteredRooms, page), [filteredRooms, page])

  function handleSearchChange(value: string) {
    setSearchQuery(value)
    setPage(1)
  }

  function handleDeckChange(value: string) {
    setDeckFilter(isDeckId(value) ? value : '')
    setPage(1)
  }

  function handleFromDateChange(value: string) {
    setFromDate(value)
    setPage(1)
  }

  function handleToDateChange(value: string) {
    setToDate(value)
    setPage(1)
  }

  function handleClearFilters() {
    setSearchQuery('')
    setDeckFilter('')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-hidden">
      <AppHeader maxWidth="6xl" />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pt-4 pb-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-1.5">
              <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Mis salas
              </h1>
              <p className="max-w-xl text-sm text-ink-soft sm:text-base">
                Retoma tus estimaciones o abre una mesa nueva para tu equipo.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {rooms && rooms.length > 0 ? (
                <AppTooltip
                  content={
                    filtersOpen
                      ? 'Ocultar filtros'
                      : hasFilters
                        ? 'Mostrar filtros (activos)'
                        : 'Mostrar filtros'
                  }
                >
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-lg"
                    className="relative bg-card"
                    aria-label={
                      filtersOpen
                        ? 'Ocultar filtros'
                        : hasFilters
                          ? 'Mostrar filtros (activos)'
                          : 'Mostrar filtros'
                    }
                    aria-expanded={filtersOpen}
                    aria-controls={filtersOpen ? 'rooms-filters' : undefined}
                    onClick={() => setFiltersOpen((open) => !open)}
                  >
                    <Funnel aria-hidden="true" />
                    {hasFilters ? (
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 right-1.5 size-2 rounded-full bg-gold-dark ring-2 ring-card"
                      />
                    ) : null}
                  </Button>
                </AppTooltip>
              ) : null}
              <Button type="button" className="h-9 px-3" onClick={() => setCreateOpen(true)}>
                <Plus aria-hidden="true" />
                Crear sala
              </Button>
            </div>
          </div>

          {rooms && rooms.length > 0 && filtersOpen ? (
            <section
              id="rooms-filters"
              aria-label="Buscar y filtrar salas"
              className="flex flex-col gap-3 rounded-2xl bg-card p-3.5 ring-1 ring-foreground/10 sm:flex-row sm:flex-wrap sm:items-end"
            >
              <div className="flex min-w-0 flex-col gap-1.5 sm:min-w-64 sm:flex-1">
                <Label htmlFor="rooms-search" className="text-xs text-muted-foreground">
                  Buscar por nombre
                </Label>
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    id="rooms-search"
                    type="search"
                    value={searchQuery}
                    onChange={(event) => handleSearchChange(event.target.value)}
                    placeholder="Nombre de la sala"
                    className="h-9 bg-parchment-light/60 pl-8"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5 sm:w-44">
                <Label htmlFor="rooms-deck" className="text-xs text-muted-foreground">
                  Mazo
                </Label>
                <Select value={deckFilter || 'all'} onValueChange={handleDeckChange}>
                  <SelectTrigger
                    id="rooms-deck"
                    aria-label="Filtrar por mazo"
                    className="h-9 w-full bg-parchment-light/60 data-[size=default]:h-9"
                  >
                    <SelectValue placeholder="Todos los mazos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los mazos</SelectItem>
                    {DECK_IDS.map((deckId) => (
                      <SelectItem key={deckId} value={deckId}>
                        {DECKS[deckId].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5 sm:w-40">
                <Label htmlFor="rooms-from" className="text-xs text-muted-foreground">
                  Creada desde
                </Label>
                <Input
                  id="rooms-from"
                  type="date"
                  value={fromDate}
                  max={toDate || undefined}
                  onChange={(event) => handleFromDateChange(event.target.value)}
                  className="h-9 bg-parchment-light/60"
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:w-40">
                <Label htmlFor="rooms-to" className="text-xs text-muted-foreground">
                  Creada hasta
                </Label>
                <Input
                  id="rooms-to"
                  type="date"
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={(event) => handleToDateChange(event.target.value)}
                  className="h-9 bg-parchment-light/60"
                />
              </div>

              {hasFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 bg-card px-3"
                  onClick={handleClearFilters}
                >
                  Limpiar filtros
                </Button>
              ) : null}
            </section>
          ) : null}
        </div>

        {isLoading ? (
          <div
            role="status"
            aria-label="Cargando tus salas"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {SKELETON_CARDS.map((index) => (
              <div
                key={index}
                className="flex flex-col gap-4 rounded-2xl bg-card p-5 ring-1 ring-foreground/10"
              >
                <div className="flex items-center gap-2">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-16 w-full rounded-xl" />
                <div className="flex gap-2">
                  <Skeleton className="h-8 w-20 rounded-lg" />
                  <Skeleton className="h-8 w-36 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            title="No se pudieron cargar tus salas"
            message="Comprueba tu conexión e inténtalo de nuevo. Tus salas siguen guardadas."
            onRetry={() => void refetch()}
            retrying={isFetching}
            headingLevel="h2"
            titleClassName="font-display text-xl font-semibold text-ink"
            buttonClassName="bg-card"
            className="text-center"
          />
        ) : !rooms || rooms.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-gold-dark/35 bg-parchment-light/60 px-5 py-12 text-center">
            <div aria-hidden="true" className="flex items-end justify-center">
              <img
                src={CARD_BACK_PATH}
                alt=""
                width={CARD_IMAGE_WIDTH}
                height={CARD_IMAGE_HEIGHT}
                loading="lazy"
                decoding="async"
                className="w-14 -rotate-6 shadow-lg sm:w-16"
              />
              <img
                src={CARD_BACK_PATH}
                alt=""
                width={CARD_IMAGE_WIDTH}
                height={CARD_IMAGE_HEIGHT}
                loading="lazy"
                decoding="async"
                className="-ml-3 w-14 rotate-6 shadow-lg sm:w-16"
              />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="font-display text-2xl font-semibold text-ink">
                Tu mesa está esperando
              </h2>
              <p className="max-w-md text-sm text-ink-soft">
                Todavía no tienes salas. Crea una para empezar una estimación o pide a tu equipo el
                enlace de una sala.
              </p>
            </div>
            <div className="mt-1 flex flex-wrap justify-center gap-2.5">
              <Button type="button" className="h-9 px-3" onClick={() => setCreateOpen(true)}>
                <Plus aria-hidden="true" />
                Crear sala
              </Button>
            </div>
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-gold-dark/35 bg-parchment-light/60 px-5 py-12 text-center">
            <span
              aria-hidden="true"
              className="flex size-14 items-center justify-center rounded-full bg-gold-pale text-gold-dark ring-1 ring-gold/50"
            >
              <SearchX className="size-6" />
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="font-display text-2xl font-semibold text-ink">Sin resultados</h2>
              <p className="max-w-md text-sm text-ink-soft">
                No hay salas que coincidan con la búsqueda o el rango de fechas.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              className="h-9 bg-card px-3"
              onClick={handleClearFilters}
            >
              Limpiar filtros
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {roomsPage.items.map((room) => (
                <li key={room.id} className="flex">
                  <RoomCard room={room} />
                </li>
              ))}
            </ul>
            <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-sm text-ink-soft">
                Mostrando {roomsPage.startItem}–{roomsPage.endItem} de {roomsPage.totalItems}{' '}
                {roomsPage.totalItems === 1 ? 'sala' : 'salas'}
              </p>
              {roomsPage.totalPages > 1 ? (
                <nav aria-label="Paginación de salas" className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 bg-card px-3"
                    disabled={roomsPage.page <= 1}
                    onClick={() => setPage(roomsPage.page - 1)}
                  >
                    <ChevronLeft aria-hidden="true" />
                    Anterior
                  </Button>
                  <span className="text-sm font-medium text-ink">
                    Página {roomsPage.page} de {roomsPage.totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 bg-card px-3"
                    disabled={roomsPage.page >= roomsPage.totalPages}
                    onClick={() => setPage(roomsPage.page + 1)}
                  >
                    Siguiente
                    <ChevronRight aria-hidden="true" />
                  </Button>
                </nav>
              ) : null}
            </div>
          </div>
        )}
      </main>

      {createOpen ? (
        <Suspense fallback={null}>
          <CreateRoomDialog open={createOpen} onOpenChange={setCreateOpen} />
        </Suspense>
      ) : null}
    </div>
  )
}
