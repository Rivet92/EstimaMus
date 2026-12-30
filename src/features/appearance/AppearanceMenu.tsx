import { Palette } from 'lucide-react'
import { AppTooltip } from '@/components/AppTooltip'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { AppearanceMenuItems } from './AppearanceMenuItems'

/** Menú de preferencias de apariencia para páginas públicas sin sesión. */
export function AppearanceMenu() {
  return (
    <DropdownMenu>
      <AppTooltip content="Apariencia">
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            className="bg-card"
            aria-label="Apariencia"
          >
            <Palette aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
      </AppTooltip>

      <DropdownMenuContent align="end" className="w-56">
        <AppearanceMenuItems showCardStyle={false} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
