import { Link } from 'react-router'
import { Pencil, Scale, Trash2 } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { ExportDataMenuItem } from './ExportDataMenuItem'

interface AccountMenuItemsProps {
  onEditProfile: () => void
  onDeleteAccount: () => void
}

/** Acciones de cuenta dentro del menú de usuario. */
export function AccountMenuItems({ onEditProfile, onDeleteAccount }: AccountMenuItemsProps) {
  return (
    <>
      <DropdownMenuItem
        className="focus:bg-foreground/5 focus:text-foreground"
        onSelect={() => onEditProfile()}
      >
        <Pencil aria-hidden="true" />
        Editar perfil
      </DropdownMenuItem>
      <ExportDataMenuItem />
      <DropdownMenuItem
        variant="destructive"
        onSelect={() => onDeleteAccount()}
      >
        <Trash2 aria-hidden="true" />
        Eliminar mi cuenta
      </DropdownMenuItem>
      <DropdownMenuItem asChild className="focus:bg-foreground/5 focus:text-foreground">
        <Link to="/aviso-legal">
          <Scale aria-hidden="true" />
          Información legal
        </Link>
      </DropdownMenuItem>
    </>
  )
}
