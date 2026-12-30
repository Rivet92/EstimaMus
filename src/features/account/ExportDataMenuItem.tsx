import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { buildExportFilename, downloadJsonFile } from '@/lib/download'
import { exportMyData } from './accountApi'

/** Opción del menú de usuario para descargar los datos personales en JSON. */
export function ExportDataMenuItem() {
  const [isExporting, setIsExporting] = useState(false)

  async function handleExport() {
    if (isExporting) return
    setIsExporting(true)

    try {
      const data = await exportMyData()
      downloadJsonFile(data, buildExportFilename())
      toast.success('Descarga preparada.')
    } catch {
      toast.error('No se pudieron descargar tus datos. Inténtalo de nuevo.')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <DropdownMenuItem
      className="focus:bg-foreground/5 focus:text-foreground"
      disabled={isExporting}
      onSelect={(event) => {
        event.preventDefault()
        void handleExport()
      }}
    >
      {isExporting ? (
        <Loader2 aria-hidden="true" className="animate-spin" />
      ) : (
        <Download aria-hidden="true" />
      )}
      {isExporting ? 'Preparando descarga…' : 'Descargar mis datos'}
    </DropdownMenuItem>
  )
}
