import { lazy, Suspense, useState } from 'react'
import { useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { ChevronDown, Loader2, LogOut } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { AccountMenuItems } from '@/features/account/AccountMenuItems'
import { DeleteAccountDialog } from '@/features/account/DeleteAccountDialog'
import { AppearanceMenuItems } from '@/features/appearance/AppearanceMenuItems'
import { getInitials } from '@/lib/format'
import { supabase } from '@/lib/supabase'
import { useAuth } from './useAuth'
import { useProfile } from './useProfile'

const EditProfileDialog = lazy(() =>
  import('@/features/account/EditProfileDialog').then((module) => ({
    default: module.EditProfileDialog,
  })),
)

/** Menú de usuario con avatar, nombre y cierre de sesión. Debe montarse dentro de BrowserRouter. */
export function UserMenu() {
  const { user } = useAuth()
  const { data: profile } = useProfile(user?.id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [editProfileOpen, setEditProfileOpen] = useState(false)
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false)

  const displayName = profile?.display_name?.trim() || 'Jugador'
  const avatarUrl = profile?.avatar_url ?? null
  const initials = getInitials(displayName)

  async function handleSignOut() {
    if (isSigningOut) return
    setIsSigningOut(true)
    queryClient.clear()

    try {
      const { error } = await supabase.auth.signOut()

      if (error) {
        const { data } = await supabase.auth.getSession()
        if (data.session) {
          toast.error('No se pudo cerrar la sesión. Comprueba tu conexión e inténtalo de nuevo.')
          return
        }
        toast.error('Se cerró la sesión en este dispositivo, pero no se pudo avisar al servidor.')
      }

      navigate('/', { replace: true })
    } catch {
      toast.error('No se pudo cerrar la sesión. Inténtalo de nuevo.')
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className="h-9 max-w-48 gap-2 rounded-full pr-2.5 pl-1.5 hover:bg-transparent aria-expanded:bg-transparent dark:hover:bg-transparent"
            aria-label={`${initials} ${displayName}, menú de cuenta`}
          >
            <Avatar size="sm" aria-hidden="true" className="ring-1 ring-gold-dark/30">
              {avatarUrl ? <AvatarImage src={avatarUrl} alt="" referrerPolicy="no-referrer" /> : null}
              <AvatarFallback className="bg-suit-bg text-xs font-semibold text-cream">
                {initials}
              </AvatarFallback>
            </Avatar>{' '}
            <span className="hidden truncate text-sm font-medium text-ink sm:inline">
              {displayName}
            </span>
            <ChevronDown aria-hidden="true" className="size-3.5 text-ink-soft" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="flex flex-col gap-0.5 px-1.5 py-1.5">
            <span className="truncate text-sm font-semibold text-foreground">{displayName}</span>
            <span className="truncate text-xs font-normal text-muted-foreground">Sesión iniciada</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <AppearanceMenuItems itemClassName="focus:bg-foreground/5 focus:text-foreground" />
          <DropdownMenuSeparator />
          <AccountMenuItems
            onEditProfile={() => setEditProfileOpen(true)}
            onDeleteAccount={() => setDeleteAccountOpen(true)}
          />
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="focus:bg-foreground/5 focus:text-foreground"
            disabled={isSigningOut}
            onSelect={(event) => {
              event.preventDefault()
              void handleSignOut()
            }}
          >
            {isSigningOut ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : (
              <LogOut aria-hidden="true" />
            )}
            {isSigningOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {editProfileOpen ? (
        <Suspense fallback={null}>
          <EditProfileDialog
            open={editProfileOpen}
            onOpenChange={setEditProfileOpen}
            currentName={profile?.display_name ?? displayName}
          />
        </Suspense>
      ) : null}

      {deleteAccountOpen ? (
        <DeleteAccountDialog open={deleteAccountOpen} onOpenChange={setDeleteAccountOpen} />
      ) : null}
    </>
  )
}
