/**
 * Solo se activa el arrastre con ratón/lápiz y cuando la mano realmente
 * desborda en horizontal. En táctil se deja el scroll nativo.
 */
export function shouldStartHandDrag(
  pointerType: string,
  scrollWidth: number,
  clientWidth: number,
): boolean {
  return pointerType !== 'touch' && scrollWidth > clientWidth
}

/**
 * Calcula el `scrollLeft` durante un arrastre: mover el puntero a la izquierda
 * desplaza la mano hacia la derecha (contenido 1:1 con el puntero, sin umbral).
 */
export function getDraggedScrollLeft(
  startScrollLeft: number,
  startX: number,
  currentX: number,
  maxScrollLeft?: number,
): number {
  const raw = startScrollLeft - (currentX - startX)
  const clampedMin = Math.max(0, raw)
  return maxScrollLeft === undefined
    ? clampedMin
    : Math.min(Math.max(0, maxScrollLeft), clampedMin)
}
