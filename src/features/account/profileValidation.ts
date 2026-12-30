import { z } from 'zod'

export const DISPLAY_NAME_MAX_LENGTH = 80

function hasControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) {
      return true
    }
  }
  return false
}

/** Esquema de validación del nombre visible (coincide con la RPC update_my_profile). */
export const editProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'Escribe un nombre visible.')
    .max(DISPLAY_NAME_MAX_LENGTH, 'El nombre no puede superar los 80 caracteres.')
    .refine(
      (value) => !hasControlCharacter(value),
      'El nombre contiene caracteres no permitidos.',
    ),
})

export type EditProfileFormValues = z.infer<typeof editProfileSchema>
