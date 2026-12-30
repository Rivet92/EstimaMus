import { Image as ImageIcon, Monitor, Moon, Sun, Type } from 'lucide-react'
import {
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { parseCardStyle, parseThemePreference } from './appearance'
import { useAppearance } from './useAppearance'
import { cn } from '@/lib/utils'

interface AppearanceMenuItemsProps {
  itemClassName?: string
  /** En páginas públicas sin sesión no se ofrecen estilos de cartas. */
  showCardStyle?: boolean
}

/** Opciones de tema y estilo de cartas para menús desplegables. */
export function AppearanceMenuItems({
  itemClassName,
  showCardStyle = true,
}: AppearanceMenuItemsProps) {
  const { themePreference, cardStyle, setThemePreference, setCardStyle } = useAppearance()

  return (
    <>
      <DropdownMenuLabel>Tema</DropdownMenuLabel>
      <DropdownMenuRadioGroup
        value={themePreference}
        onValueChange={(value) => setThemePreference(parseThemePreference(value))}
      >
        <DropdownMenuRadioItem value="light" className={cn(itemClassName)}>
          <Sun aria-hidden="true" />
          Claro
        </DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="dark" className={cn(itemClassName)}>
          <Moon aria-hidden="true" />
          Oscuro
        </DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="system" className={cn(itemClassName)}>
          <Monitor aria-hidden="true" />
          Sistema
        </DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>

      {showCardStyle ? (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Cartas</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={cardStyle}
            onValueChange={(value) => setCardStyle(parseCardStyle(value))}
          >
            <DropdownMenuRadioItem value="illustrated" className={cn(itemClassName)}>
              <ImageIcon aria-hidden="true" />
              Ilustradas
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="simple" className={cn(itemClassName)}>
              <Type aria-hidden="true" />
              Simplificadas
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </>
      ) : null}
    </>
  )
}
