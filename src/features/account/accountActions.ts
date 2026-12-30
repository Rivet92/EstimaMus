export interface PerformAccountDeletionDeps {
  deleteAccount: () => Promise<void>
  clearCache: () => void
  signOutLocal: () => Promise<unknown>
  navigateHome: () => void
}

/**
 * Ejecuta la baja de cuenta: borra en servidor, limpia caché, cierra la sesión
 * local (aunque falle, la cuenta ya no existe) y vuelve a la portada.
 */
export async function performAccountDeletion(deps: PerformAccountDeletionDeps): Promise<void> {
  await deps.deleteAccount()
  deps.clearCache()

  try {
    await deps.signOutLocal()
  } catch {
    // La cuenta ya está eliminada en servidor; la sesión local se descarta igualmente.
  }

  deps.navigateHome()
}
