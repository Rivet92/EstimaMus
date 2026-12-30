import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Save } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { translateRpcError } from '@/lib/rpcErrors'

const itemFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Escribe un título.')
    .max(200, 'El título no puede superar los 200 caracteres.'),
  description: z
    .string()
    .trim()
    .max(2000, 'La descripción no puede superar los 2000 caracteres.'),
})

export type ItemFormValues = z.infer<typeof itemFormSchema>

/** Valores ya normalizados que se envían a las mutaciones de elementos. */
export interface ItemFormSubmitValues {
  title: string
  description: string | null
}

const DEFAULT_ITEM_FORM_VALUES: ItemFormValues = {
  title: '',
  description: '',
}

const FALLBACK_ERROR = 'No se pudo guardar el elemento. Inténtalo de nuevo.'

interface ItemFormProps {
  initialValues?: ItemFormValues
  submitLabel: string
  pendingLabel: string
  onSubmit: (values: ItemFormSubmitValues) => Promise<void>
  onCancel?: () => void
  resetOnSuccess?: boolean
  formId?: string
  hideActions?: boolean
}

/**
 * Formulario compartido para añadir y editar elementos pendientes.
 * Mantiene lo escrito si falla el envío y muestra el error traducido en línea.
 */
export function ItemForm({
  initialValues = DEFAULT_ITEM_FORM_VALUES,
  submitLabel,
  pendingLabel,
  onSubmit,
  onCancel,
  resetOnSuccess = false,
  formId,
  hideActions = false,
}: ItemFormProps) {
  const [submitError, setSubmitError] = useState<string | null>(null)
  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemFormSchema),
    defaultValues: initialValues,
  })
  const isPending = form.formState.isSubmitting

  async function handleValid(values: ItemFormValues) {
    setSubmitError(null)

    const payload: ItemFormSubmitValues = {
      title: values.title.trim(),
      description: values.description.trim() || null,
    }

    try {
      await onSubmit(payload)
      if (resetOnSuccess) {
        form.reset(DEFAULT_ITEM_FORM_VALUES)
      }
    } catch (error) {
      setSubmitError(translateRpcError(error, FALLBACK_ERROR))
    }
  }

  return (
    <Form {...form}>
      <form
        id={formId}
        onSubmit={form.handleSubmit(handleValid)}
        className="flex flex-col gap-2"
        noValidate
      >
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Título</FormLabel>
              <FormControl>
                <Input
                  placeholder="Ej.: Exportar el informe en PDF"
                  autoComplete="off"
                  maxLength={200}
                  disabled={isPending}
                  className="h-9 bg-card"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Descripción</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Descripción opcional…"
                  rows={2}
                  maxLength={2000}
                  disabled={isPending}
                  className="min-h-14 resize-y bg-card"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {submitError ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {submitError}
          </p>
        ) : null}

        {hideActions ? null : (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {onCancel ? (
              <Button
                type="button"
                variant="outline"
                className="h-9"
                onClick={onCancel}
                disabled={isPending}
              >
                Cancelar
              </Button>
            ) : null}
            <Button
              type="submit"
              className="h-9 flex-1 sm:flex-none"
              disabled={isPending}
              aria-busy={isPending}
            >
              {isPending ? (
                <Loader2 aria-hidden="true" className="animate-spin" />
              ) : (
                <Save aria-hidden="true" />
              )}
              {isPending ? pendingLabel : submitLabel}
            </Button>
          </div>
        )}
      </form>
    </Form>
  )
}
