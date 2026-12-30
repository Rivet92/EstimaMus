import { describe, expect, it } from 'vitest'
import { getDraggedScrollLeft, shouldStartHandDrag } from './handDrag'

describe('shouldStartHandDrag', () => {
  it('activa el arrastre con ratón o lápiz cuando hay desbordamiento', () => {
    expect(shouldStartHandDrag('mouse', 1200, 900)).toBe(true)
    expect(shouldStartHandDrag('pen', 1200, 900)).toBe(true)
  })

  it('no lo activa en táctil ni si las cartas caben', () => {
    expect(shouldStartHandDrag('touch', 1200, 900)).toBe(false)
    expect(shouldStartHandDrag('mouse', 900, 900)).toBe(false)
    expect(shouldStartHandDrag('mouse', 800, 900)).toBe(false)
  })
})

describe('getDraggedScrollLeft', () => {
  it('mueve el scroll en sentido contrario al puntero desde el primer píxel', () => {
    expect(getDraggedScrollLeft(100, 500, 499)).toBe(101)
    expect(getDraggedScrollLeft(100, 500, 420)).toBe(180)
    expect(getDraggedScrollLeft(100, 500, 560)).toBe(40)
  })

  it('no baja de 0 ni supera el máximo', () => {
    expect(getDraggedScrollLeft(10, 500, 600)).toBe(0)
    expect(getDraggedScrollLeft(300, 500, 0, 350)).toBe(350)
    expect(getDraggedScrollLeft(100, 500, 420, 150)).toBe(150)
  })

  it('sin máximo devuelve el valor clampeado solo por abajo', () => {
    expect(getDraggedScrollLeft(50, 100, -200)).toBe(350)
  })
})
