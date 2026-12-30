#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Generador de las cartas de EstimaMus.

Genera las 46 imágenes finales (45 cartas de los cuatro mazos + dorso común)
directamente como WebP en `public/cartas/webp/`: la versión base de 480x720 y
variantes de 384x576 (`-384.webp`) y 256x384 (`-256.webp`) para `srcset`. Cada
carta se renderiza a 900x1350 en memoria, se le aplica el efecto de papel
envejecido y se reduce antes de guardarla: no deja PNG, temporales ni hojas de
contacto.

Incluye las 45 cartas de los cuatro mazos y el dorso común, todas con un único
índice en la esquina superior izquierda (emblema del palo + valor ampliado):

- Oros · Fibonacci clásica: 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233
- Copas · Fibonacci modificada canónica: 1, 2, 3, 5, 8, 13, 20, 40, 100
  (20, 40 y 100 con figuras Caballo, Reina y Rey)
- Espadas · Potencias de dos: 1, 2, 4, 8, 16, 32, 64, 128, 256
  (16, 32, 64, 128 y 256 con figuras Sota, Caballo, Reina, Rey y Emperador)
- Bastos · Tallas de camiseta: XS, S, M, L, XL, XXL, XXXL (7 figuras de corte
  reutilizando Sota, Caballo, Reina, Rey, Emperador, Emperatriz y Gran Monarca)
- Cartas especiales (`?` y pausa para el café) de los cuatro palos
- Dorso común verde y simétrico (`dorso_comun.webp`)

Requisitos: Python 3 con Pillow y numpy, y `rsvg-convert` (librsvg).
"""

from __future__ import annotations

import io
import math
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent.parent
DIR_WEBP = ROOT / "public" / "cartas" / "webp"

W, H = 900, 1350

# ---------------------------------------------------------------------------
# Paleta
# ---------------------------------------------------------------------------
INK = "#2a1a13"
INK_SOFT = "#4a3022"
PAPER = "#f3e4c4"
PAPER_LIGHT = "#f8eed6"
CREAM = "#f7eed7"
GOLD = "#d9a441"
GOLD_DARK = "#96651f"
GOLD_LIGHT = "#f4d488"
GOLD_PALE = "#f8e6b6"
CRIMSON = "#a8232a"
CRIMSON_DARK = "#781820"
CRIMSON_LIGHT = "#d45448"
WINE = "#8d1c33"
WINE_DARK = "#661327"
INDIGO = "#223f74"
INDIGO_DARK = "#16294c"
INDIGO_LIGHT = "#4268a4"
GREEN = "#4f7038"
GREEN_DARK = "#2f4d2a"
GREEN_LIGHT = "#86a15c"
STEEL = "#b9c6cb"
STEEL_DARK = "#7d8f97"
STEEL_LIGHT = "#e8eff1"
WOOD = "#a36532"
WOOD_DARK = "#6d3f1e"
WOOD_LIGHT = "#cf9557"
SKIN = "#eab98f"
SKIN_SHADE = "#cf936a"
SKIN_DARK = "#a9704f"
LIP = "#b44a44"
HAIR_DARK = "#3a2418"
HAIR_BROWN = "#6a3b1f"
HAIR_AUBURN = "#8a3d1c"
HAIR_GREY = "#b9b2a4"
HAIR_WHITE = "#e9e2d2"

SUITS = {
    "oros": {
        "nombre": "OROS",
        "singular": "oro",
        "bg": "#7b1b1f",
        "bg_dark": "#551216",
        "ribbon": "#6f161c",
        "index": "#8c1b21",
        "main": CRIMSON,
        "main_dark": CRIMSON_DARK,
        "main_light": CRIMSON_LIGHT,
        "red_suit": True,
    },
    "copas": {
        "nombre": "COPAS",
        "singular": "copa",
        "bg": "#44214f",
        "bg_dark": "#2c1436",
        "ribbon": "#3e1d49",
        "index": "#6f2148",
        "main": "#a3264a",
        "main_dark": "#741930",
        "main_light": "#c94a6b",
        "red_suit": True,
    },
    "espadas": {
        "nombre": "ESPADAS",
        "singular": "espada",
        "bg": "#1b3159",
        "bg_dark": "#12213f",
        "ribbon": "#172b50",
        "index": "#1d3563",
        "main": INDIGO,
        "main_dark": INDIGO_DARK,
        "main_light": INDIGO_LIGHT,
        "red_suit": False,
    },
    "bastos": {
        "nombre": "BASTOS",
        "singular": "basto",
        "bg": "#24452f",
        "bg_dark": "#173020",
        "ribbon": "#1e3a28",
        "index": "#2a4b2d",
        "main": GREEN,
        "main_dark": GREEN_DARK,
        "main_light": GREEN_LIGHT,
        "red_suit": False,
    },
}

VALORES = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233]
VALORES_PALO = [1, 2, 3, 4, 5, 8]
VALORES_FIGURA = [13, 21, 34, 55, 89, 144, 233]

FIGURAS = {
    13: {
        "clave": "sota",
        "nombre": "SOTA",
        "constelacion": "Sota",
    },
    21: {
        "clave": "caballo",
        "nombre": "CABALLO",
        "constelacion": "Caballo",
    },
    34: {
        "clave": "reina",
        "nombre": "REINA",
        "constelacion": "Reina",
    },
    55: {
        "clave": "rey",
        "nombre": "REY",
        "constelacion": "Rey",
    },
    89: {
        "clave": "emperador",
        "nombre": "EMPERADOR",
        "constelacion": "Emperador",
    },
    144: {
        "clave": "emperatriz",
        "nombre": "EMPERATRIZ",
        "constelacion": "Emperatriz",
    },
    233: {
        "clave": "gran_monarca",
        "nombre": "GRAN MONARCA",
        "constelacion": "Gran Monarca",
    },
}


# Valores nuevos de los mazos propuestos que reutilizan personajes de corte.
# El dibujo se genera con el tipo de figura indicado y el índice muestra el valor real.
FIGURAS.update({
    20: {"clave": "caballo", "nombre": "CABALLO", "constelacion": "Caballo"},
    40: {"clave": "reina", "nombre": "REINA", "constelacion": "Reina"},
    100: {"clave": "rey", "nombre": "REY", "constelacion": "Rey"},
    16: {"clave": "sota", "nombre": "SOTA", "constelacion": "Sota"},
    32: {"clave": "caballo", "nombre": "CABALLO", "constelacion": "Caballo"},
    64: {"clave": "reina", "nombre": "REINA", "constelacion": "Reina"},
    128: {"clave": "rey", "nombre": "REY", "constelacion": "Rey"},
    256: {"clave": "emperador", "nombre": "EMPERADOR", "constelacion": "Emperador"},
})


# ---------------------------------------------------------------------------
# Utilidades geométricas
# ---------------------------------------------------------------------------
def polos(cx: float, cy: float, r1: float, r2: float, n: int, giro: float = -90.0) -> str:
    """Puntos de una estrella de n puntas (para polígonos)."""
    pts = []
    for i in range(2 * n):
        ang = math.radians(giro + i * 180.0 / n)
        r = r1 if i % 2 == 0 else r2
        pts.append(f"{cx + r * math.cos(ang):.2f},{cy + r * math.sin(ang):.2f}")
    return " ".join(pts)


def rayo(cx: float, cy: float, r1: float, r2: float, a_ini: float, a_fin: float) -> str:
    """Cuña de rayo entre dos ángulos (grados)."""
    a1, a2 = math.radians(a_ini), math.radians(a_fin)
    x1, y1 = cx + r1 * math.cos(a1), cy + r1 * math.sin(a1)
    x2, y2 = cx + r2 * math.cos(a1), cy + r2 * math.sin(a1)
    x3, y3 = cx + r2 * math.cos(a2), cy + r2 * math.sin(a2)
    x4, y4 = cx + r1 * math.cos(a2), cy + r1 * math.sin(a2)
    return f"M {x1:.2f} {y1:.2f} L {x2:.2f} {y2:.2f} L {x3:.2f} {y3:.2f} L {x4:.2f} {y4:.2f} Z"


# ---------------------------------------------------------------------------
# Símbolos de los palos (diseñados alrededor de 0,0; ~100 uds. de alto)
# ---------------------------------------------------------------------------
def simbolo_oro() -> str:
    beads = []
    for i in range(20):
        a = math.radians(i * 18.0)
        bx, by = 44.2 * math.cos(a), 44.2 * math.sin(a)
        beads.append(f'<circle cx="{bx:.2f}" cy="{by:.2f}" r="2.0" fill="{GOLD_LIGHT}" stroke="{GOLD_DARK}" stroke-width="0.9"/>')
    return f"""
    <g class="simbolo oro">
      <circle cx="2.5" cy="3.5" r="48" fill="#3a2414" opacity="0.22"/>
      <circle cx="0" cy="0" r="48" fill="{GOLD}" stroke="{INK}" stroke-width="4.6"/>
      <circle cx="0" cy="0" r="40.5" fill="none" stroke="{GOLD_DARK}" stroke-width="2.6"/>
      <circle cx="0" cy="0" r="38" fill="none" stroke="{GOLD_LIGHT}" stroke-width="2.2"/>
      {''.join(beads)}
      <circle cx="0" cy="0" r="32" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="3"/>
      <polygon points="{polos(0, 0, 26, 11.5, 8)}" fill="{CRIMSON}" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
      <circle cx="0" cy="0" r="6.2" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.2"/>
      <path d="M -27 -14 A 30.5 30.5 0 0 1 -10 -28" fill="none" stroke="{CREAM}" stroke-width="3.2" stroke-linecap="round" opacity="0.85"/>
    </g>"""


def simbolo_copa() -> str:
    return f"""
    <g class="simbolo copa">
      <path d="M -3.6 -61 H 3.6 V -52 H 12 V -45 H 3.6 V -35 H -3.6 V -45 H -12 V -52 H -3.6 Z"
            fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M -32 -24 Q 0 -31 32 -24 Q 31 2 13 16 L -13 16 Q -31 2 -32 -24 Z"
            fill="{GOLD}" stroke="{INK}" stroke-width="4.6" stroke-linejoin="round"/>
      <ellipse cx="0" cy="-24" rx="32" ry="8.2" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="4.2"/>
      <ellipse cx="0" cy="-23" rx="24" ry="4.8" fill="{CRIMSON_DARK}" stroke="{INK}" stroke-width="2.2"/>
      <path d="M -22 -12 Q -18 3 -6 11" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.4" stroke-linecap="round" opacity="0.9"/>
      <circle cx="0" cy="-1" r="5.2" fill="{CRIMSON}" stroke="{INK}" stroke-width="2"/>
      <rect x="-5.2" y="16" width="10.4" height="20" fill="{GOLD}" stroke="{INK}" stroke-width="4.2"/>
      <ellipse cx="0" cy="28" rx="12.5" ry="8" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="3.5"/>
      <path d="M -7 36 Q -18 43 -33 45 Q 0 56 33 45 Q 18 43 7 36 Z"
            fill="{GOLD}" stroke="{INK}" stroke-width="4.6" stroke-linejoin="round"/>
      <path d="M -23 46 Q 0 51.5 23 46" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3" stroke-linecap="round"/>
    </g>"""


def simbolo_espada() -> str:
    return f"""
    <g class="simbolo espada">
      <path d="M 0 -62 L 11 -40 L 14 -8 L 12 26 L -12 26 L -14 -8 L -11 -40 Z"
            fill="{STEEL}" stroke="{INK}" stroke-width="4.6" stroke-linejoin="round"/>
      <path d="M 0 -55 L 0 26" fill="none" stroke="{STEEL_DARK}" stroke-width="2.6"/>
      <path d="M -7.5 -35 L -9.5 -6 L -7.5 18" fill="none" stroke="{STEEL_LIGHT}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M -34 24 Q -24 38 -10 33 L -7 25 L 7 25 L 10 33 Q 24 38 34 24 Q 33 41 12 44 L -12 44 Q -33 41 -34 24 Z"
            fill="{GOLD}" stroke="{INK}" stroke-width="4.2" stroke-linejoin="round"/>
      <circle cx="0" cy="32" r="4.4" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2"/>
      <rect x="-7" y="36" width="14" height="22" rx="3" fill="{CRIMSON}" stroke="{INK}" stroke-width="3.5"/>
      <path d="M -7 42 L 7 47 M -7 49 L 7 54" fill="none" stroke="{GOLD_LIGHT}" stroke-width="2.6"/>
      <circle cx="0" cy="60" r="8.2" fill="{GOLD}" stroke="{INK}" stroke-width="3.6"/>
      <circle cx="0" cy="60" r="3.2" fill="{CRIMSON}" stroke="{INK}" stroke-width="1.6"/>
    </g>"""


def simbolo_basto() -> str:
    return f"""
    <g class="simbolo basto">
      <path d="M -11 57 C -13 45 -9 36 -10 26 C -12 12 -13 -2 -11 -16 C -16 -24 -19 -38 -12 -48 C -9 -56 3 -62 13 -56 C 22 -52 23 -42 17 -32 C 15 -27 12 -22 12 -16 C 13 0 10 12 11 26 C 12 38 8 46 11 57 C 5 60 -5 60 -11 57 Z"
            fill="{WOOD}" stroke="{INK}" stroke-width="4.6" stroke-linejoin="round"/>
      <ellipse cx="-1" cy="-53" rx="11" ry="4.6" fill="{WOOD_LIGHT}" stroke="{INK}" stroke-width="3"/>
      <path d="M -5 -40 Q 1 -18 -4 10 M 5 -34 Q 2 0 5 28 M -7 24 Q -4 38 -6 48 M 6 -46 Q 10 -38 6 -28"
            fill="none" stroke="{WOOD_DARK}" stroke-width="2.6" stroke-linecap="round" opacity="0.85"/>
      <ellipse cx="-6" cy="-8" rx="4.2" ry="6.2" fill="{WOOD_DARK}" stroke="{INK}" stroke-width="2"/>
      <ellipse cx="4.5" cy="18" rx="4" ry="5" fill="{WOOD_DARK}" stroke="{INK}" stroke-width="2"/>
      <path d="M 11 -24 Q 30 -35 37 -22 Q 25 -12 11 -24 Z" fill="{GREEN}" stroke="{INK}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M 11 -24 Q 24 -24 34 -23" fill="none" stroke="{GREEN_DARK}" stroke-width="1.8"/>
      <path d="M -11 4 Q -30 -3 -35 10 Q -22 18 -11 4 Z" fill="{GREEN_LIGHT}" stroke="{INK}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M -11 4 Q -24 6 -32 9" fill="none" stroke="{GREEN_DARK}" stroke-width="1.8"/>
      <path d="M -12.5 -11 Q 0 -7 12.5 -11 L 12.3 -4 Q 0 0 -12.3 -4 Z" fill="{GOLD}" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>
    </g>"""


SIMBOLOS = {
    "oros": simbolo_oro,
    "copas": simbolo_copa,
    "espadas": simbolo_espada,
    "bastos": simbolo_basto,
}


def icono(palo: str, x: float, y: float, escala: float = 1.0, giro: float = 0.0, extra: str = "") -> str:
    t = f"translate({x:.2f},{y:.2f}) scale({escala:.4f})"
    if giro:
        t += f" rotate({giro:.2f})"
    return f'<g transform="{t}" {extra}>{SIMBOLOS[palo]()}</g>'


# ---------------------------------------------------------------------------
# Plantilla común de carta
# ---------------------------------------------------------------------------
def defs_comunes(palo: str) -> str:
    return f"""
    <defs>
      <clipPath id="clip-carta">
        <rect x="0" y="0" width="{W}" height="{H}" rx="38" ry="38"/>
      </clipPath>
      <clipPath id="clip-arco">
        <path d="M 170 1118 L 170 590 C 170 392 286 242 450 242 C 614 242 730 392 730 590 L 730 1118 Q 730 1152 696 1152 L 204 1152 Q 170 1152 170 1118 Z"/>
      </clipPath>
      <pattern id="damask" width="48" height="48" patternUnits="userSpaceOnUse">
        <path d="M 24 4 L 34 24 L 24 44 L 14 24 Z" fill="none" stroke="{GOLD_LIGHT}" stroke-width="1.7" opacity="0.34"/>
        <path d="M 24 16 L 28.5 24 L 24 32 L 19.5 24 Z" fill="{GOLD_LIGHT}" opacity="0.24"/>
        <circle cx="0" cy="0" r="2.1" fill="{GOLD_LIGHT}" opacity="0.34"/>
        <circle cx="48" cy="0" r="2.1" fill="{GOLD_LIGHT}" opacity="0.34"/>
        <circle cx="0" cy="48" r="2.1" fill="{GOLD_LIGHT}" opacity="0.34"/>
        <circle cx="48" cy="48" r="2.1" fill="{GOLD_LIGHT}" opacity="0.34"/>
      </pattern>
      <pattern id="ermine" width="46" height="46" patternUnits="userSpaceOnUse">
        <rect width="46" height="46" fill="#f4ebd8"/>
        <path d="M 11 10 q 4.5 -4.5 9 0 q -4.5 2.5 -4.5 10.5 q 0 -8 -4.5 -10.5 Z" fill="{INK}"/>
        <path d="M 34 33 q 4.5 -4.5 9 0 q -4.5 2.5 -4.5 10.5 q 0 -8 -4.5 -10.5 Z" fill="{INK}"/>
      </pattern>
      <pattern id="brocado" width="40" height="40" patternUnits="userSpaceOnUse">
        <rect width="40" height="40" fill="#f2e3bf"/>
        <path d="M 20 8 L 23 17 L 32 20 L 23 23 L 20 32 L 17 23 L 8 20 L 17 17 Z" fill="{GOLD}" opacity="0.55"/>
        <circle cx="20" cy="20" r="2.6" fill="{CRIMSON}" opacity="0.65"/>
        <circle cx="0" cy="0" r="2.2" fill="{GOLD_DARK}" opacity="0.45"/>
        <circle cx="40" cy="0" r="2.2" fill="{GOLD_DARK}" opacity="0.45"/>
        <circle cx="0" cy="40" r="2.2" fill="{GOLD_DARK}" opacity="0.45"/>
        <circle cx="40" cy="40" r="2.2" fill="{GOLD_DARK}" opacity="0.45"/>
      </pattern>
      <radialGradient id="halo-suave" cx="50%" cy="42%" r="62%">
        <stop offset="0%" stop-color="#fff2cc" stop-opacity="0.16"/>
        <stop offset="70%" stop-color="#fff2cc" stop-opacity="0.0"/>
      </radialGradient>
    </defs>"""


def fondo_carta() -> str:
    return f"""
    <g clip-path="url(#clip-carta)">
      <rect x="0" y="0" width="{W}" height="{H}" fill="{PAPER}"/>
      <!-- taracea muy tenue de fondo -->
      <rect x="46" y="46" width="808" height="1258" rx="22" fill="none" stroke="{GOLD_DARK}" stroke-width="1.2" opacity="0.25"/>
    </g>"""


def marco_carta() -> str:
    # pequeñas filigranas en las esquinas del marco
    esquinas = []
    for cx, cy in [(54, 54), (846, 54), (54, 1296), (846, 1296)]:
        esquinas.append(
            f'<g transform="translate({cx},{cy})">'
            f'<path d="M 0 -13 L 13 0 L 0 13 L -13 0 Z" fill="{GOLD}" stroke="{INK}" stroke-width="2.4"/>'
            f'<path d="M 0 -6 L 6 0 L 0 6 L -6 0 Z" fill="{CRIMSON}" stroke="{INK}" stroke-width="1.6"/>'
            f'</g>'
        )
    return f"""
    <g clip-path="url(#clip-carta)">
      <!-- borde exterior -->
      <rect x="24" y="24" width="852" height="1302" rx="26" fill="none" stroke="{INK}" stroke-width="10"/>
      <rect x="24" y="24" width="852" height="1302" rx="26" fill="none" stroke="{GOLD}" stroke-width="5.5"/>
      <rect x="38" y="38" width="824" height="1274" rx="20" fill="none" stroke="{CRIMSON}" stroke-width="3.6"/>
      <rect x="46" y="46" width="808" height="1258" rx="16" fill="none" stroke="{GOLD_DARK}" stroke-width="1.6" opacity="0.8"/>
      {''.join(esquinas)}
      <!-- filigranas centrales de los lados -->
      <g fill="{GOLD}" stroke="{INK}" stroke-width="1.8" opacity="0.9">
        <path d="M 24 675 L 32 661 L 40 675 L 32 689 Z"/>
        <path d="M 876 675 L 868 661 L 860 675 L 868 689 Z"/>
      </g>
    </g>"""


def indice_corner(palo: str, valor, esquina: str = "sup-izq", con_palo: bool = True) -> str:
    """Índice grande de esquina: emblema del palo a la izquierda y número a su derecha.

    En las cartas especiales (valor "?") solo se dibuja el signo, sin emblema.
    """
    info = SUITS[palo]
    n = str(valor)
    color = info["index"]
    if n == "?":
        sello = ""
        texto = (
            f'<text x="116" y="164" text-anchor="middle" font-family="Noto Serif" font-weight="900" font-size="126" '
            f'fill="{color}" stroke="{PAPER}" stroke-width="2.6" paint-order="stroke" letter-spacing="-2">{n}</text>'
        )
    else:
        # Índice ampliado y con margen, igual que en las cartas de tallas.
        sello = icono(palo, 120, 146, 1.05) if con_palo else ""
        texto = (
            f'<text x="186" y="188" text-anchor="start" font-family="Noto Serif" font-weight="900" font-size="122" '
            f'fill="{color}" stroke="{PAPER}" stroke-width="3.0" paint-order="stroke" letter-spacing="-2">{n}</text>'
        )
    # grupo en esquina superior izquierda
    g = f"""
      <g>
        {sello}
        {texto}
      </g>"""
    if esquina == "sup-izq":
        return g
    return f'<g transform="rotate(180 450 675)">{g}</g>'


def roseton_fondo() -> str:
    """Rosetón tenue para las cartas de palos."""
    cx, cy = 450, 680
    lineas = []
    for i in range(24):
        a = math.radians(i * 15)
        r1, r2 = 150, 330
        x1, y1 = cx + r1 * math.cos(a), cy + r1 * math.sin(a)
        x2, y2 = cx + r2 * math.cos(a), cy + r2 * math.sin(a)
        lineas.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}"/>')
    return f"""
    <g stroke="{GOLD_DARK}" fill="none" opacity="0.30">
      <circle cx="{cx}" cy="{cy}" r="340" stroke-width="2"/>
      <circle cx="{cx}" cy="{cy}" r="326" stroke-width="1.2"/>
      <circle cx="{cx}" cy="{cy}" r="150" stroke-width="1.5"/>
      <g stroke-width="1.1">{''.join(lineas)}</g>
      <polygon points="{polos(cx, cy, 330, 150, 12, -90)}" stroke-width="1.4" opacity="0.7"/>
    </g>"""


# ---------------------------------------------------------------------------
# Cartas de palos (1, 2, 3, 5, 8)
# ---------------------------------------------------------------------------
POSICIONES_PALOS = {
    1: [(450, 680, 3.65)],
    2: [(450, 448, 2.55), (450, 912, 2.55)],
    3: [(450, 356, 2.18), (450, 680, 2.18), (450, 1004, 2.18)],
    4: [(298, 430, 1.98), (602, 430, 1.98), (298, 930, 1.98), (602, 930, 1.98)],
    5: [(298, 420, 1.98), (602, 420, 1.98), (450, 680, 1.98), (298, 940, 1.98), (602, 940, 1.98)],
    8: [
        (298, 326, 1.66), (602, 326, 1.66),
        (298, 556, 1.66), (602, 556, 1.66),
        (298, 786, 1.66), (602, 786, 1.66),
        (298, 1016, 1.66), (602, 1016, 1.66),
    ],
}


def svg_carta_palo(palo: str, valor: int) -> str:
    pips = []
    # orden de dibujo: de abajo arriba para que las sombras no se pisen
    for x, y, esc in reversed(POSICIONES_PALOS[valor]):
        pips.append(icono(palo, x, y, esc))
    if valor == 1:
        # rayos y aro alrededor del as
        rayos = "".join(
            f'<path d="{rayo(450, 680, 278, 322 if i % 2 == 0 else 302, i * 15 - 3.0, i * 15 + 3.0)}" fill="{GOLD}" stroke="{INK}" stroke-width="1.8" opacity="0.85"/>'
            for i in range(24)
        )
        halo = f"""
        <g opacity="0.95">
          <circle cx="450" cy="680" r="272" fill="none" stroke="{GOLD_DARK}" stroke-width="2.5"/>
          <circle cx="450" cy="680" r="262" fill="none" stroke="{GOLD_DARK}" stroke-width="1.2"/>
          {rayos}
        </g>"""
    else:
        halo = ""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
      {defs_comunes(palo)}
      {fondo_carta()}
      {marco_carta()}
      {roseton_fondo()}
      {halo}
      {''.join(pips)}
      {indice_corner(palo, valor, "sup-izq")}
    </svg>"""


# ---------------------------------------------------------------------------
# Figuras de la corte
# ---------------------------------------------------------------------------
def _paleta_figura(palo: str) -> dict:
    info = SUITS[palo]
    if info["red_suit"]:
        cape, cape_dark, cape_light = INDIGO, INDIGO_DARK, INDIGO_LIGHT
    else:
        cape, cape_dark, cape_light = CRIMSON, CRIMSON_DARK, CRIMSON_LIGHT
    return {
        "cape": cape,
        "cape_dark": cape_dark,
        "cape_light": cape_light,
        "royal": info["main"],
        "royal_dark": info["main_dark"],
        "royal_light": info["main_light"],
        "bg": info["bg"],
        "bg_dark": info["bg_dark"],
        "ribbon": info["ribbon"],
    }


def cuello() -> str:
    """Cuello largo que se dibuja ANTES del ropaje para que quede unido al cuerpo."""
    return f'<path d="M 419 590 L 408 872 Q 450 894 492 872 L 481 590 Z" fill="{SKIN_SHADE}" stroke="{INK}" stroke-width="4.6" stroke-linejoin="round"/>'


def cara_base(tono: str = "hombre", barba: str | None = None, bigote: bool = False,
              arrugas: bool = False) -> str:
    """Rostro estilizado de frente, centrado en x=450, ojos a la altura 515."""
    s = []
    # orejas
    s.append(f'<ellipse cx="380" cy="528" rx="13" ry="21" fill="{SKIN}" stroke="{INK}" stroke-width="4.4"/>')
    s.append(f'<ellipse cx="520" cy="528" rx="13" ry="21" fill="{SKIN}" stroke="{INK}" stroke-width="4.4"/>')
    s.append(f'<path d="M 376 522 Q 382 528 377 536 M 524 522 Q 518 528 523 536" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>')
    # rostro
    s.append(f'<path d="M 382 510 C 382 458 408 426 450 426 C 492 426 518 458 518 510 C 518 558 498 602 450 614 C 402 602 382 558 382 510 Z" fill="{SKIN}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>')
    # sombra lateral
    s.append(f'<path d="M 500 462 C 518 510 512 562 484 594 C 506 560 506 502 488 456 Z" fill="{SKIN_SHADE}" opacity="0.5"/>')
    # mejillas
    s.append(f'<circle cx="408" cy="558" r="13" fill="#d87866" opacity="0.28"/>')
    s.append(f'<circle cx="492" cy="558" r="13" fill="#d87866" opacity="0.28"/>')
    # ojos
    if tono == "mujer":
        sw_eye, sw_brow, sw_nose = 2.8, 3.6, 3.2
        s.append(f'<path d="M 402 514 Q 420 502 439 514 Q 420 524 402 514 Z" fill="#fbf3df" stroke="{INK}" stroke-width="{sw_eye}"/>')
        s.append(f'<path d="M 461 514 Q 480 502 498 514 Q 480 524 461 514 Z" fill="#fbf3df" stroke="{INK}" stroke-width="{sw_eye}"/>')
        # pestañas
        s.append(f'<path d="M 402 514 L 396 509 M 407 509 L 403 503 M 493 509 L 499 503 M 498 514 L 504 509" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>')
        s.append(f'<path d="M 401 498 Q 420 487 440 495" fill="none" stroke="{INK}" stroke-width="{sw_brow}" stroke-linecap="round"/>')
        s.append(f'<path d="M 460 495 Q 480 487 499 498" fill="none" stroke="{INK}" stroke-width="{sw_brow}" stroke-linecap="round"/>')
    else:
        sw_nose = 4.2
        s.append(f'<path d="M 403 515 Q 420 504 438 515 Q 421 526 403 515 Z" fill="#fbf3df" stroke="{INK}" stroke-width="3.2"/>')
        s.append(f'<path d="M 462 515 Q 480 504 497 515 Q 479 526 462 515 Z" fill="#fbf3df" stroke="{INK}" stroke-width="3.2"/>')
        s.append(f'<path d="M 400 497 Q 420 487 440 496" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>')
        s.append(f'<path d="M 460 496 Q 480 487 500 497" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>')
    # pupilas
    s.append(f'<circle cx="421" cy="514" r="5.6" fill="{INK}"/>')
    s.append(f'<circle cx="479" cy="514" r="5.6" fill="{INK}"/>')
    s.append(f'<circle cx="422.8" cy="512.2" r="1.7" fill="#fff8e8"/>')
    s.append(f'<circle cx="480.8" cy="512.2" r="1.7" fill="#fff8e8"/>')
    # nariz
    s.append(f'<path d="M 450 508 C 446 530 444 546 441 556 C 445 564 456 565 462 558" fill="none" stroke="{INK}" stroke-width="{sw_nose}" stroke-linecap="round" stroke-linejoin="round"/>')
    s.append(f'<path d="M 440 559 Q 445 565 450 562" fill="none" stroke="{INK}" stroke-width="2.8" stroke-linecap="round"/>')
    if arrugas:
        s.append(f'<path d="M 426 538 Q 420 552 424 566 M 474 538 Q 480 552 476 566" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round" opacity="0.55"/>')
        s.append(f'<path d="M 430 490 Q 420 488 410 493 M 470 490 Q 480 488 490 493" fill="none" stroke="{INK}" stroke-width="2.2" stroke-linecap="round" opacity="0.6"/>')
    # boca
    if tono == "mujer":
        s.append(f'<path d="M 429 583 Q 440 576 450 581 Q 460 576 471 583 Q 461 595 450 595 Q 439 595 429 583 Z" fill="{LIP}" stroke="{INK}" stroke-width="2.8" stroke-linejoin="round"/>')
        s.append(f'<path d="M 432 585 Q 450 588 468 585" fill="none" stroke="{INK}" stroke-width="1.8" opacity="0.7"/>')
    else:
        s.append(f'<path d="M 431 582 Q 450 577 469 582" fill="none" stroke="{INK}" stroke-width="4.2" stroke-linecap="round"/>')
        s.append(f'<path d="M 437 589 Q 450 596 463 589 Q 450 592 437 589 Z" fill="{LIP}" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>')
    # bigote y barba (encima de la boca)
    if bigote:
        col = barba or HAIR_DARK
        s.append(f'<path d="M 411 577 C 426 565 442 567 450 577 C 458 567 474 565 489 577 C 477 591 459 590 450 582 C 441 590 423 591 411 577 Z" fill="{col}" stroke="{INK}" stroke-width="3.6" stroke-linejoin="round"/>')
        s.append(f'<path d="M 425 578 Q 438 574 446 580 M 475 578 Q 462 574 454 580" fill="none" stroke="{GOLD_LIGHT}" stroke-width="1.4" opacity="0.45"/>')
    if barba:
        if barba == "larga":
            beard = ("M 384 544 C 378 590 390 640 410 676 C 424 702 438 716 450 724 C 462 716 476 702 490 676 "
                     "C 510 640 522 590 516 544 C 508 578 494 598 474 610 C 464 618 458 626 450 636 "
                     "C 442 626 436 618 426 610 C 406 598 392 578 384 544 Z")
            col = HAIR_WHITE
        elif barba == "corta":
            beard = ("M 385 548 C 381 588 400 630 450 648 C 500 630 519 588 515 548 C 506 578 490 596 470 604 "
                     "L 450 616 L 430 604 C 410 596 394 578 385 548 Z")
            col = HAIR_GREY
        else:
            beard = ("M 385 548 C 381 588 400 632 450 650 C 500 632 519 588 515 548 C 506 578 490 596 470 604 "
                     "L 450 617 L 430 604 C 410 596 394 578 385 548 Z")
            col = HAIR_DARK
        s.append(f'<path d="{beard}" fill="{col}" stroke="{INK}" stroke-width="4.6" stroke-linejoin="round"/>')
        # pelo interior de la barba
        s.append(f'<path d="M 410 600 Q 416 622 432 634 M 490 600 Q 484 622 468 634 M 450 624 L 450 642 M 428 612 Q 438 624 444 634 M 472 612 Q 462 624 456 634" fill="none" stroke="{INK}" stroke-width="2.2" stroke-linecap="round" opacity="0.5"/>')
        if barba == "larga":
            s.append(f'<path d="M 422 664 Q 436 690 450 706 M 478 664 Q 464 690 450 706 M 438 650 Q 444 676 450 690 M 462 650 Q 456 676 450 690" fill="none" stroke="{INK}" stroke-width="2.2" stroke-linecap="round" opacity="0.45"/>')
    return "".join(s)


def pelo_corto(color: str = HAIR_BROWN, flequillo: bool = True) -> str:
    s = f'<path d="M 379 514 C 364 452 398 406 450 404 C 502 406 536 452 521 514 C 514 478 500 452 470 446 C 450 456 430 464 412 458 C 398 468 386 486 379 514 Z" fill="{color}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
    if flequillo:
        s += f'<path d="M 398 458 C 414 466 430 462 442 452 M 458 452 C 474 464 492 462 504 454 M 420 438 Q 450 424 480 438" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round" opacity="0.65"/>'
    else:
        s += f'<path d="M 400 438 Q 450 420 500 438" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round" opacity="0.6"/>'
    return s


def pelo_largo(color: str = HAIR_AUBURN, ondas: bool = True) -> str:
    s = [
        f'<path d="M 450 398 C 368 398 342 468 354 544 C 362 612 336 662 322 730 C 352 752 402 730 402 664 C 400 620 388 576 388 524 C 398 478 420 462 450 462 C 480 462 502 478 512 524 C 512 576 500 620 498 664 C 498 730 548 752 578 730 C 564 662 538 612 546 544 C 558 468 532 398 450 398 Z" fill="{color}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        # ondas laterales
        f'<path d="M 368 520 C 356 564 376 592 362 632 C 352 662 362 694 352 720 M 532 520 C 544 564 524 592 538 632 C 548 662 538 694 548 720" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round" opacity="0.6"/>',
        f'<path d="M 376 560 C 384 590 370 612 378 640 M 524 560 C 516 590 530 612 522 640" fill="none" stroke="{GOLD_LIGHT}" stroke-width="2.4" stroke-linecap="round" opacity="0.4"/>',
    ]
    return "".join(s)


def pelo_recogido(color: str = "#c8973f") -> str:
    """Peinado recogido con ondas para la emperatriz (va detrás del rostro)."""
    return (
        f'<path d="M 450 390 C 374 390 352 452 360 512 C 366 566 386 594 398 626 C 414 612 410 574 404 544 C 396 500 414 468 450 466 C 486 468 504 500 496 544 C 490 574 486 612 502 626 C 514 594 534 566 540 512 C 548 452 526 390 450 390 Z" fill="{color}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
        f'<path d="M 370 500 C 366 536 384 560 376 592 M 530 500 C 534 536 516 560 524 592 M 392 446 Q 450 414 508 446" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round" opacity="0.6"/>'
        f'<path d="M 378 466 Q 450 424 522 466" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3" stroke-linecap="round" opacity="0.55"/>'
    )


def pelo_frontal(color: str = HAIR_AUBURN, raya_centro: bool = True) -> str:
    """Ondas frontales que caen sobre la frente (se dibujan después del rostro)."""
    return (
        f'<path d="M 450 402 C 402 402 376 436 378 476 C 392 458 410 452 430 462 C 436 448 442 440 450 432 C 458 440 464 448 470 462 C 490 452 508 458 522 476 C 524 436 498 402 450 402 Z" fill="{color}" stroke="{INK}" stroke-width="4.6" stroke-linejoin="round"/>'
        f'<path d="M 398 438 Q 410 444 420 452 M 502 438 Q 490 444 480 452" fill="none" stroke="{GOLD_LIGHT}" stroke-width="2.4" stroke-linecap="round" opacity="0.45"/>'
    )


def corona_reina() -> str:
    s = [
        f'<path d="M 388 398 L 384 366 Q 398 370 404 384 L 420 350 Q 428 372 438 380 L 450 340 Q 462 372 470 380 L 480 384 Q 496 370 500 384 L 516 366 L 512 398 Z" fill="{GOLD}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 386 388 L 510 388 L 512 426 Q 450 436 388 426 Z" fill="{GOLD}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 392 398 Q 450 406 508 398" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3" stroke-linecap="round"/>',
    ]
    for x, y in [(384, 362), (420, 346), (450, 336), (480, 346), (516, 362)]:
        s.append(f'<circle cx="{x}" cy="{y}" r="5.6" fill="{CREAM}" stroke="{INK}" stroke-width="2.4"/>')
    for x, col in [(404, CRIMSON), (428, INDIGO), (450, CRIMSON), (472, INDIGO), (496, CRIMSON)]:
        s.append(f'<circle cx="{x}" cy="408" r="5.2" fill="{col}" stroke="{INK}" stroke-width="2"/>')
    return "".join(s)


def corona_rey() -> str:
    s = [
        f'<path d="M 390 398 C 398 356 502 356 510 398 Z" fill="{CRIMSON_DARK}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 380 400 L 376 358 L 402 380 L 424 338 L 450 376 L 476 338 L 498 380 L 524 358 L 520 400 Z" fill="{GOLD}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 384 390 L 516 390 L 518 430 Q 450 440 382 430 Z" fill="{GOLD}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 388 400 Q 450 409 512 400" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.2" stroke-linecap="round"/>',
    ]
    for x, y in [(376, 354), (424, 334), (476, 334), (524, 354)]:
        s.append(f'<circle cx="{x}" cy="{y}" r="6.2" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.4"/>')
    for x, col in [(398, CRIMSON), (424, INDIGO), (450, CRIMSON), (476, INDIGO), (502, CRIMSON)]:
        s.append(f'<circle cx="{x}" cy="411" r="5.6" fill="{col}" stroke="{INK}" stroke-width="2"/>')
        s.append(f'<circle cx="{x}" cy="411" r="1.8" fill="{CREAM}"/>')
    return "".join(s)


def corona_emperatriz() -> str:
    s = [
        f'<path d="M 388 398 C 394 350 506 350 512 398 Z" fill="{CRIMSON}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        # arcos dorados
        f'<path d="M 392 398 C 396 352 426 320 450 300 C 474 320 504 352 508 398" fill="none" stroke="{INK}" stroke-width="15" stroke-linecap="round"/>',
        f'<path d="M 392 398 C 396 352 426 320 450 300 C 474 320 504 352 508 398" fill="none" stroke="{GOLD}" stroke-width="9" stroke-linecap="round"/>',
        f'<path d="M 450 300 C 436 330 430 366 432 398 M 450 300 C 464 330 470 366 468 398" fill="none" stroke="{INK}" stroke-width="11" stroke-linecap="round"/>',
        f'<path d="M 450 300 C 436 330 430 366 432 398 M 450 300 C 464 330 470 366 468 398" fill="none" stroke="{GOLD}" stroke-width="5.5" stroke-linecap="round"/>',
        # banda
        f'<path d="M 380 392 Q 450 404 520 392 L 520 430 Q 450 442 380 430 Z" fill="{GOLD}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 386 402 Q 450 413 514 402" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.2" stroke-linecap="round"/>',
        # orbe y cruz
        f'<circle cx="450" cy="288" r="11" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="4"/>',
        f'<path d="M 450 262 V 280 M 441 270 H 459" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>',
        f'<path d="M 450 262 V 280 M 441 270 H 459" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3" stroke-linecap="round"/>',
    ]
    # perlas en los arcos
    for x, y in [(408, 360), (426, 334), (444, 316), (456, 316), (474, 334), (492, 360)]:
        s.append(f'<circle cx="{x}" cy="{y}" r="4.6" fill="{CREAM}" stroke="{INK}" stroke-width="2"/>')
    for x, col in [(396, CRIMSON), (420, INDIGO), (450, INDIGO), (480, INDIGO), (504, CRIMSON)]:
        s.append(f'<circle cx="{x}" cy="414" r="5.6" fill="{col}" stroke="{INK}" stroke-width="2"/>')
        s.append(f'<circle cx="{x}" cy="410" r="1.7" fill="{CREAM}"/>')
    # pedrería colgante
    for x in (424, 450, 476):
        s.append(f'<path d="M {x} 433 L {x-4} 443 Q {x} 451 {x+4} 443 Z" fill="{CREAM}" stroke="{INK}" stroke-width="2"/>')
    return "".join(s)


def corona_sol() -> str:
    """Corona radiante del Gran Monarca."""
    s = [
        f'<path d="M 382 398 C 390 356 510 356 518 398 Z" fill="{CRIMSON_DARK}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 376 402 L 368 366 L 392 382 L 402 336 L 424 374 L 436 320 L 450 292 L 464 320 L 476 374 L 498 336 L 508 382 L 532 366 L 524 402 Z" fill="{GOLD}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 380 390 L 520 390 L 522 432 Q 450 444 378 432 Z" fill="{GOLD}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 386 401 Q 450 412 514 401" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.4" stroke-linecap="round"/>',
    ]
    for x, y in [(368, 362), (402, 332), (436, 316), (450, 288), (464, 316), (498, 332), (532, 362)]:
        s.append(f'<circle cx="{x}" cy="{y}" r="6.2" fill="{CRIMSON}" stroke="{INK}" stroke-width="2.6"/>')
        s.append(f'<circle cx="{x-1.6}" cy="{y-1.8}" r="2" fill="{GOLD_LIGHT}"/>')
    for x, col in [(396, CRIMSON), (424, INDIGO), (450, CRIMSON), (476, INDIGO), (504, CRIMSON)]:
        s.append(f'<circle cx="{x}" cy="413" r="6" fill="{col}" stroke="{INK}" stroke-width="2.2"/>')
        s.append(f'<circle cx="{x}" cy="413" r="2" fill="{CREAM}"/>')
    return "".join(s)


def laurel_emperador() -> str:
    """Corona de laurel dorada + diadema."""
    s = []
    # hojas a lo largo de un arco
    for lado in (-1, 1):
        for i in range(9):
            frac = i / 8.0
            ang = math.radians(200 + frac * 140)  # arco superior
            # posición sobre la cabeza
            cx = 450 + lado * 92 * math.sin(math.radians(frac * 90)) * (1 if lado == 1 else 1)
            # parametrización más simple: arco desde el centro arriba hasta la sien
            theta = math.radians(90 - frac * 82)
            cx = 450 + lado * 92 * math.cos(theta)
            cy = 506 - 100 * math.sin(theta)
            rot = lado * (theta * 180 / math.pi - 90 - 38)
            s.append(
                f'<g transform="translate({cx:.1f},{cy:.1f}) rotate({rot:.1f})">'
                f'<path d="M 0 0 Q 16 -13 38 -6 Q 26 10 0 0 Z" fill="{GOLD}" stroke="{INK}" stroke-width="3.2" stroke-linejoin="round"/>'
                f'<path d="M 3 0 Q 19 -4 33 -5" fill="none" stroke="{GOLD_DARK}" stroke-width="1.7"/>'
                f'</g>'
            )
    # diadema
    s.append(f'<path d="M 382 434 Q 450 414 518 434 L 518 458 Q 450 440 382 458 Z" fill="{GOLD}" stroke="{INK}" stroke-width="4.6" stroke-linejoin="round"/>')
    s.append(f'<path d="M 390 444 Q 450 426 510 444" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3" stroke-linecap="round"/>')
    for x, col in [(408, CRIMSON), (450, INDIGO), (492, CRIMSON)]:
        s.append(f'<circle cx="{x}" cy="442" r="6" fill="{col}" stroke="{INK}" stroke-width="2.2"/>')
        s.append(f'<circle cx="{x}" cy="442" r="2" fill="{CREAM}"/>')
    return "".join(s)


def gorro_sota(pal: dict) -> str:
    hat = pal["cape"]
    hat_light = pal["cape_light"]
    s = [
        # pluma
        f'<path d="M 486 400 C 506 348 552 316 612 300 C 602 348 560 394 498 418 Z" fill="{CREAM}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 600 304 C 598 342 562 384 506 410 C 545 372 572 342 600 304 Z" fill="{pal["royal_light"]}" stroke="{INK}" stroke-width="3.4" stroke-linejoin="round"/>',
        f'<path d="M 490 404 C 520 364 558 334 604 304" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>',
        f'<path d="M 536 352 Q 554 340 566 324 M 548 364 Q 570 350 584 334 M 522 368 Q 540 350 548 336" fill="none" stroke="{INK}" stroke-width="2.2" stroke-linecap="round" opacity="0.6"/>',
        # copa del gorro
        f'<path d="M 368 448 C 356 402 390 366 450 358 C 512 360 544 398 528 446 C 500 426 400 428 368 448 Z" fill="{hat}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 390 392 C 378 412 380 430 388 442" fill="none" stroke="{hat_light}" stroke-width="4" stroke-linecap="round" opacity="0.8"/>',
        # vuelta dorada
        f'<path d="M 368 448 C 396 422 504 420 528 446 L 524 464 C 496 440 400 442 372 466 Z" fill="{GOLD}" stroke="{INK}" stroke-width="4.6" stroke-linejoin="round"/>',
        f'<path d="M 384 450 Q 450 430 514 450" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3" stroke-linecap="round"/>',
        # broche
        f'<circle cx="450" cy="430" r="10" fill="{CRIMSON}" stroke="{INK}" stroke-width="3"/>',
        f'<circle cx="450" cy="430" r="3.6" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="1.6"/>',
    ]
    return "".join(s)


def yelmo_caballo(pal: dict) -> str:
    s = [
        # penacho
        f'<path d="M 468 386 C 520 342 574 362 596 446 C 570 424 544 414 512 430 Z" fill="{pal["royal"]}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 486 392 C 526 366 560 374 582 420" fill="none" stroke="{pal["royal_light"]}" stroke-width="4" stroke-linecap="round" opacity="0.8"/>',
        # cresta
        f'<path d="M 436 372 C 442 346 462 346 468 372 L 460 392 L 444 392 Z" fill="{STEEL_LIGHT}" stroke="{INK}" stroke-width="4.4" stroke-linejoin="round"/>',
        f'<path d="M 450 356 V 388" fill="none" stroke="{STEEL_DARK}" stroke-width="2.6"/>',
        # cúpula
        f'<path d="M 376 486 C 366 430 396 384 450 368 C 504 384 534 430 524 486 C 506 462 486 452 450 452 C 414 452 394 462 376 486 Z" fill="{STEEL}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 390 446 C 386 418 406 394 428 386" fill="none" stroke="{STEEL_LIGHT}" stroke-width="4" stroke-linecap="round" opacity="0.9"/>',
        # ala / visera
        f'<path d="M 356 492 Q 400 458 450 460 Q 500 458 544 492 Q 550 508 538 520 Q 502 486 450 488 Q 398 486 362 520 Q 350 508 356 492 Z" fill="{STEEL_LIGHT}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 366 492 Q 402 468 450 470 Q 498 468 534 492" fill="none" stroke="{GOLD}" stroke-width="5" stroke-linecap="round"/>',
        # carrilleras
        f'<path d="M 368 512 L 386 504 L 392 570 Q 378 566 368 552 Z" fill="{STEEL}" stroke="{INK}" stroke-width="4.4" stroke-linejoin="round"/>',
        f'<path d="M 532 512 L 514 504 L 508 570 Q 522 566 532 552 Z" fill="{STEEL}" stroke="{INK}" stroke-width="4.4" stroke-linejoin="round"/>',
        f'<circle cx="378" cy="534" r="3.6" fill="{GOLD}" stroke="{INK}" stroke-width="1.8"/>',
        f'<circle cx="522" cy="534" r="3.6" fill="{GOLD}" stroke="{INK}" stroke-width="1.8"/>',
    ]
    return "".join(s)


def hombreras_armadura() -> str:
    return (
        f'<path d="M 288 820 C 280 770 330 744 380 766 C 362 792 350 822 346 854 C 316 856 292 844 288 820 Z" fill="{STEEL}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
        f'<path d="M 612 820 C 620 770 570 744 520 766 C 538 792 550 822 554 854 C 584 856 608 844 612 820 Z" fill="{STEEL}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
        f'<path d="M 300 800 C 322 780 350 774 372 782 M 600 800 C 578 780 550 774 528 782" fill="none" stroke="{GOLD}" stroke-width="5" stroke-linecap="round"/>'
        f'<path d="M 296 824 C 314 836 330 842 344 840 M 604 824 C 586 836 570 842 556 840" fill="none" stroke="{STEEL_DARK}" stroke-width="3" stroke-linecap="round"/>'
    )


def cadena_y_medallon(palo: str, y: float = 884) -> str:
    return (
        f'<path d="M 356 794 Q 370 866 428 {y-8} M 544 794 Q 530 866 472 {y-8}" fill="none" stroke="{INK}" stroke-width="8" stroke-linecap="round"/>'
        f'<path d="M 356 794 Q 370 866 428 {y-8} M 544 794 Q 530 866 472 {y-8}" fill="none" stroke="{GOLD}" stroke-width="4" stroke-linecap="round"/>'
        f'<circle cx="450" cy="{y}" r="34" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>'
        f'<circle cx="450" cy="{y}" r="29" fill="none" stroke="{GOLD}" stroke-width="3"/>'
        f'{icono(palo, 450, y, 0.5)}'
    )


def mano_izq_pecho(manga: str) -> str:
    """Brazo izquierdo (vista espectador) doblado, con la mano sobre el pecho."""
    s = [
        # manga superior abullonada
        f'<path d="M 334 802 C 292 802 262 838 260 886 C 260 924 282 946 308 940 C 330 934 342 908 346 876 C 348 846 354 824 366 808 Z" fill="{manga}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 286 842 C 274 862 270 886 274 906" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.2" stroke-linecap="round" opacity="0.55"/>',
        # antebrazo
        f'<path d="M 286 898 C 308 890 334 892 352 902 L 370 882 L 390 899 L 368 930 C 342 940 310 940 288 930 Z" fill="{manga}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 300 912 Q 328 918 352 912" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3" stroke-linecap="round" opacity="0.55"/>',
        # puño
        f'<path d="M 356 900 L 374 880 L 390 893 L 372 913 Z" fill="{GOLD}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>',
        # mano
        f'<path d="M 378 884 C 388 876 402 876 410 884 C 416 892 412 902 402 906 C 390 910 380 906 374 898 Z" fill="{SKIN}" stroke="{INK}" stroke-width="4.2" stroke-linejoin="round"/>',
        f'<path d="M 392 886 Q 402 886 408 890 M 390 894 Q 400 894 406 898" fill="none" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>',
        f'<path d="M 377 888 Q 380 878 389 880" fill="none" stroke="{INK}" stroke-width="3.8" stroke-linecap="round"/>',
    ]
    return "".join(s)


def brazo_derecho_emblema(palo: str, manga: str, puño: str = GOLD, joyas: bool = False) -> str:
    """Brazo derecho (vista espectador) sosteniendo el emblema del palo."""
    s = [
        f'<path d="M 568 806 C 612 804 656 826 678 862 C 692 892 680 922 652 934 C 626 926 602 898 586 868 C 576 850 566 838 552 834 Z" fill="{manga}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 590 842 C 612 858 632 884 644 912" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.2" stroke-linecap="round" opacity="0.5"/>',
        # puño
        f'<path d="M 630 902 Q 652 884 676 896 L 672 918 Q 650 930 634 924 Z" fill="{puño}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>',
        f'<ellipse cx="644" cy="882" rx="25" ry="19" transform="rotate(16 644 882)" fill="{SKIN}" stroke="{INK}" stroke-width="4.4"/>',
    ]
    if joyas:
        s.append(f'<path d="M 606 852 Q 630 842 654 858" fill="none" stroke="{GOLD}" stroke-width="5" stroke-linecap="round"/>')
    s.append(icono(palo, 640, 784, 1.42))
    # pulgar por delante
    s.append(f'<path d="M 618 848 Q 634 842 646 856 Q 638 868 622 862 Z" fill="{SKIN}" stroke="{INK}" stroke-width="3.8" stroke-linejoin="round"/>')
    return "".join(s)


def brazo_izq_cetro(palo: str, manga: str, puño: str = GOLD, joyas: bool = False) -> str:
    """Brazo izquierdo (vista espectador) sosteniendo el cetro con el emblema por remate."""
    s = [
        # asta del cetro
        f'<path d="M 246 764 L 246 1004" fill="none" stroke="{INK}" stroke-width="14" stroke-linecap="round"/>',
        f'<path d="M 246 764 L 246 1004" fill="none" stroke="{GOLD}" stroke-width="8" stroke-linecap="round"/>',
        f'<path d="M 246 804 L 246 990" fill="none" stroke="{GOLD_LIGHT}" stroke-width="2.6" stroke-linecap="round" opacity="0.8"/>',
    ]
    # remate: emblema del palo
    s.append(icono(palo, 246, 706, 1.3))
    # pequeño collar del remate
    s.append(f'<path d="M 230 766 Q 246 778 262 766 L 258 782 Q 246 790 234 782 Z" fill="{GOLD}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>')
    # manga
    s.append(f'<path d="M 332 806 C 292 800 246 816 224 844 C 210 864 218 888 242 896 C 266 890 286 876 306 860 C 326 848 344 844 356 842 Z" fill="{manga}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>')
    s.append(f'<path d="M 300 824 C 276 834 254 854 242 876" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.2" stroke-linecap="round" opacity="0.5"/>')
    # puño
    s.append(f'<path d="M 258 836 Q 242 822 224 834 L 226 856 Q 240 870 258 866 Z" fill="{puño}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>')
    # mano
    s.append(f'<ellipse cx="247" cy="850" rx="25" ry="21" fill="{SKIN}" stroke="{INK}" stroke-width="4.4"/>')
    # dedos sobre el asta
    s.append(f'<path d="M 230 842 Q 247 846 263 842 M 230 852 Q 247 856 263 852 M 232 862 Q 247 866 260 862" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>')
    if joyas:
        s.append(f'<path d="M 212 842 Q 236 826 262 832" fill="none" stroke="{GOLD}" stroke-width="5" stroke-linecap="round"/>')
    return "".join(s)


def orbe_mano_derecha() -> str:
    """Orbe dorado con cruz sostenido por la mano derecha."""
    s = [
        f'<path d="M 644 900 C 606 900 574 884 558 858 C 568 830 592 816 618 814 C 640 822 656 850 660 878 Z" fill="var(--manga)" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>',
        f'<path d="M 614 892 C 594 884 578 870 568 856" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.2" stroke-linecap="round" opacity="0.5"/>',
        f'<path d="M 612 894 Q 630 876 656 880 L 660 902 Q 640 914 618 908 Z" fill="{GOLD}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>',
        # orbe
        f'<circle cx="652" cy="832" r="40" fill="{GOLD}" stroke="{INK}" stroke-width="5"/>',
        f'<path d="M 618 814 Q 650 800 686 814" fill="none" stroke="{GOLD_LIGHT}" stroke-width="4" stroke-linecap="round"/>',
        f'<path d="M 616 846 Q 652 862 688 846" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>',
        f'<path d="M 616 846 Q 652 862 688 846" fill="none" stroke="{GOLD_LIGHT}" stroke-width="2.4" stroke-linecap="round"/>',
        f'<circle cx="636" cy="842" r="5.5" fill="{CRIMSON}" stroke="{INK}" stroke-width="2"/>',
        f'<circle cx="668" cy="842" r="5.5" fill="{CRIMSON}" stroke="{INK}" stroke-width="2"/>',
        f'<path d="M 652 802 V 772 M 640 784 H 664" fill="none" stroke="{INK}" stroke-width="11" stroke-linecap="round"/>',
        f'<path d="M 652 802 V 772 M 640 784 H 664" fill="none" stroke="{GOLD_LIGHT}" stroke-width="5" stroke-linecap="round"/>',
        # mano bajo el orbe
        f'<ellipse cx="644" cy="882" rx="27" ry="20" fill="{SKIN}" stroke="{INK}" stroke-width="4.4"/>',
        f'<path d="M 630 866 Q 646 860 660 870 Q 652 882 634 878 Z" fill="{SKIN}" stroke="{INK}" stroke-width="3.8" stroke-linejoin="round"/>',
        f'<path d="M 632 886 Q 646 892 658 886" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>',
    ]
    return "".join(s)


def sol_radiante(cx: float = 450, cy: float = 505, r_int: float = 132, r_largo: float = 232,
                 r_corto: float = 198, n: int = 20) -> str:
    s = []
    for i in range(n):
        a = i * 360.0 / n - 90
        r2 = r_largo if i % 2 == 0 else r_corto
        s.append(f'<path d="{rayo(cx, cy, r_int, r2, a - 360.0 / n * 0.30, a + 360.0 / n * 0.30)}" fill="{GOLD}" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="{r_int + 6}" fill="{GOLD}" stroke="{INK}" stroke-width="3.2"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="{r_int}" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3" opacity="0.9"/>')
    return "".join(s)


def aro_halo(extra: bool = False) -> str:
    s = f'<circle cx="450" cy="540" r="158" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.6" opacity="0.85"/>'
    s += f'<circle cx="450" cy="540" r="170" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3" stroke-dasharray="3 11" stroke-linecap="round" opacity="0.8"/>'
    if extra:
        s += f'<circle cx="450" cy="540" r="184" fill="none" stroke="{GOLD}" stroke-width="2" opacity="0.55"/>'
    return s


def arco_figura(palo: str) -> str:
    return f"""
    <g fill="none" stroke-linejoin="round">
      <path d="M 170 1118 L 170 590 C 170 392 286 242 450 242 C 614 242 730 392 730 590 L 730 1118 Q 730 1152 696 1152 L 204 1152 Q 170 1152 170 1118 Z"
            stroke="{INK}" stroke-width="17"/>
      <path d="M 170 1118 L 170 590 C 170 392 286 242 450 242 C 614 242 730 392 730 590 L 730 1118 Q 730 1152 696 1152 L 204 1152 Q 170 1152 170 1118 Z"
            stroke="{GOLD}" stroke-width="8"/>
      <path d="M 180 1114 L 180 590 C 180 400 291 255 450 255 C 609 255 720 400 720 590 L 720 1114 Q 720 1142 694 1142 L 206 1142 Q 180 1142 180 1114 Z"
            stroke="{GOLD_LIGHT}" stroke-width="2.2" opacity="0.9"/>
    </g>"""


def fondo_arco(palo: str) -> str:
    info = SUITS[palo]
    return f"""
    <g clip-path="url(#clip-arco)">
      <rect x="170" y="242" width="560" height="910" fill="{info['bg']}"/>
      <rect x="170" y="242" width="560" height="910" fill="url(#damask)"/>
      <rect x="170" y="242" width="560" height="910" fill="url(#halo-suave)"/>
      <!-- franja inferior de terciopelo -->
      <rect x="170" y="1040" width="560" height="112" fill="{info['bg_dark']}" opacity="0.55"/>
    </g>"""


def figura_cuerpo(palo: str, tipo: str) -> tuple[str, str]:
    """Devuelve (svg_detras_de_cabeza, svg_delante_de_cabeza) para el torso y ropajes."""
    pal = _paleta_figura(palo)
    cape, cape_d = pal["cape"], pal["cape_dark"]
    royal, royal_d, royal_l = pal["royal"], pal["royal_dark"], pal["royal_light"]
    detras, delante = [], []

    # ---- capa / manto exterior ----
    if tipo in ("rey", "emperador"):
        detras.append(
            f'<path d="M 180 1160 C 174 980 200 828 314 760 C 364 740 412 760 450 792 C 488 760 536 740 586 760 C 700 828 726 980 720 1160 Z" fill="{cape}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
            f'<path d="M 200 1150 C 196 1000 218 870 312 806 M 700 1150 C 704 1000 682 870 588 806" fill="none" stroke="{pal["cape_light"]}" stroke-width="4" stroke-linecap="round" opacity="0.5"/>'
        )
    elif tipo == "gran_monarca":
        # manto de armiño
        detras.append(
            f'<path d="M 174 1160 C 168 976 196 822 316 754 C 366 734 414 758 450 790 C 486 758 534 734 584 754 C 704 822 732 976 726 1160 Z" fill="url(#ermine)" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
            f'<path d="M 192 1150 C 190 1000 212 862 310 796 M 708 1150 C 710 1000 688 862 590 796" fill="none" stroke="{GOLD}" stroke-width="7" stroke-linecap="round"/>'
            f'<path d="M 192 1150 C 190 1000 212 862 310 796 M 708 1150 C 710 1000 688 862 590 796" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="10 8"/>'
        )
    else:
        detras.append(
            f'<path d="M 184 1160 C 178 980 204 834 312 766 C 362 746 410 762 450 792 C 490 762 538 746 588 766 C 696 834 722 980 716 1160 Z" fill="{cape}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
            f'<path d="M 202 1150 C 198 1000 220 872 312 808 M 698 1150 C 702 1000 680 872 588 808" fill="none" stroke="{pal["cape_light"]}" stroke-width="4" stroke-linecap="round" opacity="0.5"/>'
        )

    # ---- torso ----
    if tipo == "caballo":
        # coraza de acero
        detras.append(
            f'<path d="M 288 1160 C 292 968 330 828 404 746 L 496 746 C 570 828 608 968 612 1160 Z" fill="{STEEL}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
            f'<path d="M 336 840 C 380 800 520 800 564 840" fill="none" stroke="{GOLD}" stroke-width="7" stroke-linecap="round"/>'
            f'<path d="M 338 840 C 380 802 520 802 562 840" fill="none" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>'
            f'<path d="M 450 804 V 1150 M 330 988 Q 450 1022 570 988 M 318 1082 Q 450 1118 582 1082" fill="none" stroke="{STEEL_DARK}" stroke-width="3.4" stroke-linecap="round"/>'
            f'<path d="M 374 824 C 360 900 352 1000 356 1090 M 526 824 C 540 900 548 1000 544 1090" fill="none" stroke="{STEEL_LIGHT}" stroke-width="5" stroke-linecap="round" opacity="0.9"/>'
            + "".join(f'<circle cx="{x}" cy="{y}" r="4.2" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="1.8"/>' for x, y in [(346, 868), (554, 868), (340, 1000), (560, 1000), (334, 1092), (566, 1092)])
        )
        detras.append(hombreras_armadura())
    elif tipo == "emperador":
        # coraza bajo manto imperial
        detras.append(
            f'<path d="M 300 1160 C 304 980 336 836 404 750 L 496 750 C 564 836 596 980 600 1160 Z" fill="{STEEL}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
            f'<path d="M 318 892 Q 450 940 582 892 L 586 940 Q 450 990 314 940 Z" fill="{GOLD}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
            f'<path d="M 322 902 Q 450 948 578 902" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3" stroke-linecap="round"/>'
            f'<path d="M 314 1000 Q 450 1046 586 1000 M 310 1080 Q 450 1126 590 1080" fill="none" stroke="{GOLD}" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M 450 950 V 1150 M 372 836 C 360 916 352 1008 356 1096 M 528 836 C 540 916 548 1008 544 1096" fill="none" stroke="{STEEL_DARK}" stroke-width="3.4" stroke-linecap="round"/>'
            f'<path d="M 384 830 C 372 910 366 1004 368 1090 M 516 830 C 528 910 534 1004 532 1090" fill="none" stroke="{STEEL_LIGHT}" stroke-width="4.6" stroke-linecap="round" opacity="0.85"/>'
        )
        # hombreras doradas
        detras.append(
            f'<path d="M 290 826 C 282 776 334 750 384 772 C 366 796 354 826 350 858 C 320 860 294 848 290 826 Z" fill="{GOLD}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
            f'<path d="M 610 826 C 618 776 566 750 516 772 C 534 796 546 826 550 858 C 580 860 606 848 610 826 Z" fill="{GOLD}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
            f'<path d="M 304 806 C 324 786 350 780 372 788 M 596 806 C 576 786 550 780 528 788" fill="none" stroke="{GOLD_LIGHT}" stroke-width="4" stroke-linecap="round"/>'
        )
    elif tipo in ("reina", "emperatriz"):
        # cuerpo + corpiño
        detras.append(
            f'<path d="M 296 1160 C 300 972 336 836 404 752 L 496 752 C 564 836 600 972 604 1160 Z" fill="url(#brocado)" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
            f'<path d="M 372 798 Q 450 842 528 798 L 556 920 Q 450 992 344 920 Z" fill="{royal}" stroke="{INK}" stroke-width="5.4" stroke-linejoin="round"/>'
            f'<path d="M 384 820 Q 450 858 516 820" fill="none" stroke="{GOLD}" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M 450 852 V 958 M 376 902 Q 414 930 450 934 M 524 902 Q 486 930 450 934" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.4" stroke-linecap="round"/>'
        )
        # sobrefalda con pliegues
        detras.append(
            f'<path d="M 342 1002 Q 450 1042 558 1002 L 590 1160 L 310 1160 Z" fill="{royal}" stroke="{INK}" stroke-width="5.4" stroke-linejoin="round" opacity="0.96"/>'
            f'<path d="M 366 1024 Q 360 1090 350 1150 M 402 1036 Q 398 1100 392 1150 M 450 1042 V 1150 M 498 1036 Q 502 1100 508 1150 M 534 1024 Q 540 1090 550 1150" fill="none" stroke="{GOLD}" stroke-width="4" stroke-linecap="round"/>'
            + "".join(f'<circle cx="{x}" cy="{y}" r="4.2" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="1.8"/>' for x, y in [(376, 1000), (450, 1012), (524, 1000), (410, 1050), (490, 1050)])
        )
        # escote / camisa (subido para acortar el cuello)
        detras.append(
            f'<path d="M 392 692 Q 450 730 508 692 L 520 742 Q 450 842 380 742 Z" fill="{CREAM}" stroke="{INK}" stroke-width="4.6" stroke-linejoin="round"/>'
            f'<path d="M 402 722 Q 450 756 498 722" fill="none" stroke="{GOLD}" stroke-width="3" stroke-linecap="round"/>'
        )
    elif tipo in ("rey", "gran_monarca"):
        # cuerpo, vuelta dorada y bordado central
        detras.append(
            f'<path d="M 294 1160 C 298 968 334 826 404 746 L 496 746 C 566 826 602 968 606 1160 Z" fill="{royal}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
            f'<path d="M 404 748 L 450 846 L 496 748 L 522 788 L 450 910 L 378 788 Z" fill="{GOLD}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
            f'<path d="M 412 770 L 450 852 L 488 770" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.2" stroke-linecap="round"/>'
            f'<path d="M 450 910 V 1150" fill="none" stroke="{GOLD}" stroke-width="9"/>'
            f'<path d="M 450 910 V 1150" fill="none" stroke="{INK}" stroke-width="2.4" stroke-dasharray="2 10" stroke-linecap="round"/>'
            f'<path d="M 358 1000 Q 450 1032 542 1000 M 344 1084 Q 450 1118 556 1084" fill="none" stroke="{GOLD}" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M 358 1000 Q 450 1032 542 1000 M 344 1084 Q 450 1118 556 1084" fill="none" stroke="{INK}" stroke-width="2" stroke-linecap="round" opacity="0.55"/>'
        )
        if tipo == "rey":
            # cuello de armiño
            detras.append(
                f'<path d="M 296 758 C 326 718 382 712 422 738 Q 450 766 478 738 C 518 712 574 718 604 758 C 596 802 552 816 512 794 Q 450 824 388 794 C 348 816 304 802 296 758 Z" fill="url(#ermine)" stroke="{INK}" stroke-width="5.4" stroke-linejoin="round"/>'
                f'<path d="M 310 772 Q 350 742 396 758 M 590 772 Q 550 742 504 758" fill="none" stroke="{GOLD}" stroke-width="5" stroke-linecap="round"/>'
            )
    else:
        # sota: jubón real con mangas abullonadas
        detras.append(
            f'<path d="M 298 1160 C 302 972 338 834 404 746 L 496 746 C 562 834 598 972 602 1160 Z" fill="{royal}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
            f'<path d="M 296 1040 Q 450 1084 604 1040 L 620 1160 L 280 1160 Z" fill="{royal_d}" stroke="{INK}" stroke-width="5.4" stroke-linejoin="round"/>'
            f'<path d="M 450 812 V 1150" fill="none" stroke="{GOLD}" stroke-width="7"/>'
            f'<path d="M 450 812 V 1150" fill="none" stroke="{INK}" stroke-width="2" stroke-dasharray="2 12" stroke-linecap="round"/>'
            + "".join(f'<circle cx="450" cy="{y}" r="5.4" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2"/>' for y in range(860, 1060, 34))
            + f'<path d="M 352 980 L 382 992 M 346 1016 L 378 1028 M 518 992 L 548 980 M 522 1028 L 554 1016" fill="none" stroke="{CREAM}" stroke-width="5" stroke-linecap="round"/>'
            + f'<path d="M 352 980 L 382 992 M 346 1016 L 378 1028 M 518 992 L 548 980 M 522 1028 L 554 1016" fill="none" stroke="{INK}" stroke-width="2" stroke-linecap="round"/>'
            + f'<path d="M 402 700 Q 450 738 498 700 L 514 742 Q 450 790 386 742 Z" fill="{CREAM}" stroke="{INK}" stroke-width="4.6" stroke-linejoin="round"/>'
            + f'<path d="M 400 718 Q 450 756 500 718" fill="none" stroke="{GOLD}" stroke-width="4" stroke-linecap="round"/>'
        )

    return "".join(detras), "".join(delante)


def _svg_figura_tipo(palo: str, tipo: str, indices_svg: str, cinta_svg: str = "") -> str:
    pal = _paleta_figura(palo)
    cape, royal = pal["cape"], pal["royal"]
    royal_l, royal_d = pal["royal_light"], pal["royal_dark"]

    cuerpo, _ = figura_cuerpo(palo, tipo)
    capas = []  # se van apilando en orden

    # 1. fondo y halo
    if tipo == "gran_monarca":
        capas.append(sol_radiante(450, 530, 128, 228, 194, 22))
    elif tipo == "emperatriz":
        capas.append(sol_radiante(450, 530, 132, 214, 184, 20))
    capas.append(aro_halo(extra=tipo in ("emperador", "emperatriz", "gran_monarca")))

    # 1b. cuello, debajo del ropaje para que quede perfectamente unido al cuerpo
    capas.append(cuello())

    # 2. atributos
    usa_cetro = tipo in ("rey", "emperador", "emperatriz", "gran_monarca")
    usa_orbe = tipo in ("rey", "emperador", "emperatriz", "gran_monarca")

    manga_izq = cape
    manga_der = royal if tipo in ("sota", "reina", "emperatriz") else cape
    if tipo in ("sota", "reina", "emperatriz"):
        # mangas de la ropa interior (brocado claro) para contrastar con el manto
        manga_izq = "url(#brocado)"
    if tipo == "caballo":
        manga_izq = manga_der = cape
    if tipo in ("rey", "gran_monarca"):
        manga_izq = manga_der = royal
    if tipo in ("emperador",):
        # mangas del color imperial, distinguibles sobre el manto
        manga_izq = manga_der = royal

    # 3. torso, ropajes
    capas.append(cuerpo)
    if tipo == "caballo":
        # gorguera de acero que tapa la base del cuello
        capas.append(
            f'<path d="M 400 752 C 398 712 420 690 450 690 C 480 690 502 712 500 752 L 486 790 Q 450 810 414 790 Z" fill="{STEEL}" stroke="{INK}" stroke-width="5.5" stroke-linejoin="round"/>'
            f'<path d="M 406 742 Q 450 768 494 742" fill="none" stroke="{GOLD}" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M 450 700 V 802" fill="none" stroke="{STEEL_DARK}" stroke-width="3"/>'
            f'<circle cx="424" cy="768" r="3.6" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="1.8"/>'
            f'<circle cx="476" cy="768" r="3.6" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="1.8"/>'
        )
    elif tipo == "emperador":
        # gola imperial dorada
        capas.append(
            f'<path d="M 396 760 C 398 720 420 700 450 700 C 480 700 502 720 504 760 L 490 800 Q 450 822 410 800 Z" fill="{GOLD}" stroke="{INK}" stroke-width="5.5" stroke-linejoin="round"/>'
            f'<path d="M 404 748 Q 450 780 496 748" fill="none" stroke="{GOLD_LIGHT}" stroke-width="4" stroke-linecap="round"/>'
            f'<path d="M 450 712 V 810" fill="none" stroke="{INK}" stroke-width="2.4" stroke-dasharray="3 8" stroke-linecap="round"/>'
            f'<circle cx="420" cy="776" r="3.8" fill="{CRIMSON}" stroke="{INK}" stroke-width="1.8"/>'
            f'<circle cx="480" cy="776" r="3.8" fill="{CRIMSON}" stroke="{INK}" stroke-width="1.8"/>'
        )

    # 3b. brazo izquierdo (por delante del manto para que se vea la manga)
    if usa_cetro:
        capas.append(brazo_izq_cetro(palo, manga_izq, GOLD, joyas=tipo in ("emperatriz", "gran_monarca")))
    else:
        capas.append(mano_izq_pecho(manga_izq))

    # 4. brazo derecho con emblema u orbe
    if usa_orbe:
        capas.append(orbe_mano_derecha().replace("var(--manga)", manga_der))
    else:
        capas.append(brazo_derecho_emblema(palo, manga_der, GOLD, joyas=tipo in ("reina", "emperatriz", "sota")))

    # 5. cadena y medallón con el palo (debajo de la barba)
    if tipo in ("rey", "emperador", "gran_monarca"):
        capas.append(cadena_y_medallon(palo, 884))
    elif tipo in ("reina", "emperatriz"):
        # collar enjoyado
        capas.append(
            f'<path d="M 388 758 Q 402 822 450 832 Q 498 822 512 758" fill="none" stroke="{INK}" stroke-width="8" stroke-linecap="round"/>'
            f'<path d="M 388 758 Q 402 822 450 832 Q 498 822 512 758" fill="none" stroke="{GOLD_LIGHT}" stroke-width="4" stroke-linecap="round"/>'
            + "".join(f'<circle cx="{x}" cy="{y}" r="4.2" fill="{CREAM}" stroke="{INK}" stroke-width="1.8"/>' for x, y in [(402,794),(420,816),(450,826),(480,816),(498,794)])
            + f'<path d="M 450 834 L 438 852 L 450 876 L 462 852 Z" fill="{CRIMSON}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
            + f'<circle cx="450" cy="834" r="5" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2"/>'
        )
        capas.append(cadena_y_medallon(palo, 930))
    else:
        capas.append(cadena_y_medallon(palo, 892))

    # 6. cabeza y pelo (desplazados hacia abajo para que el cuello sea corto y natural)
    cabeza = []
    if tipo == "sota":
        cabeza.append(pelo_corto(HAIR_BROWN))
        cabeza.append(cara_base("hombre"))
        cabeza.append(gorro_sota(pal))
        # patillas
        cabeza.append(f'<path d="M 384 494 C 380 522 384 544 392 556 L 400 524 Z M 516 494 C 520 522 516 544 508 556 L 500 524 Z" fill="{HAIR_BROWN}" stroke="{INK}" stroke-width="3.6" stroke-linejoin="round"/>')
    elif tipo == "caballo":
        cabeza.append(cara_base("hombre", bigote=True))
        cabeza.append(yelmo_caballo(pal))
        # bigote castaño
        cabeza.append(f'<path d="M 411 578 C 426 566 442 568 450 578 C 458 568 474 566 489 578 C 477 592 459 591 450 583 C 441 591 423 592 411 578 Z" fill="{HAIR_BROWN}" stroke="{INK}" stroke-width="3.6" stroke-linejoin="round"/>')
    elif tipo == "reina":
        cabeza.append(pelo_largo(HAIR_AUBURN))
        cabeza.append(cara_base("mujer"))
        cabeza.append(pelo_frontal(HAIR_AUBURN))
        cabeza.append(corona_reina())
        # pendientes
        for x in (370, 530):
            cabeza.append(f'<circle cx="{x}" cy="558" r="6" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.6"/>')
            cabeza.append(f'<path d="M {x} 564 Q {x-8} 580 {x} 592 Q {x+8} 580 {x} 564 Z" fill="{CREAM}" stroke="{INK}" stroke-width="2.6"/>')
    elif tipo == "rey":
        cabeza.append(pelo_corto(HAIR_DARK, flequillo=False))
        cabeza.append(cara_base("hombre", barba="oscura", bigote=False))
        cabeza.append(corona_rey())
    elif tipo == "emperador":
        cabeza.append(pelo_corto(HAIR_GREY, flequillo=False))
        cabeza.append(cara_base("hombre", barba="corta", bigote=False, arrugas=True))
        cabeza.append(laurel_emperador())
    elif tipo == "emperatriz":
        cabeza.append(pelo_recogido("#c8973f"))
        cabeza.append(cara_base("mujer", arrugas=False))
        cabeza.append(pelo_frontal("#c8973f"))
        cabeza.append(corona_emperatriz())
        # pendientes de perlas
        for x in (370, 530):
            cabeza.append(f'<circle cx="{x}" cy="556" r="6" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.6"/>')
            cabeza.append(f'<circle cx="{x}" cy="572" r="7.5" fill="{CREAM}" stroke="{INK}" stroke-width="2.6"/>')
            cabeza.append(f'<path d="M {x} 580 Q {x-8} 594 {x} 606 Q {x+8} 594 {x} 580 Z" fill="{CREAM}" stroke="{INK}" stroke-width="2.6"/>')
    elif tipo == "gran_monarca":
        cabeza.append(pelo_corto(HAIR_WHITE, flequillo=False))
        cabeza.append(cara_base("hombre", barba="larga", bigote=False, arrugas=True))
        cabeza.append(corona_sol())
        # bigote blanco sobre la boca
        cabeza.append(f'<path d="M 408 576 C 424 562 442 566 450 577 C 458 566 476 562 492 576 C 480 592 460 592 450 583 C 440 592 420 592 408 576 Z" fill="{HAIR_WHITE}" stroke="{INK}" stroke-width="3.8" stroke-linejoin="round"/>')
    capas.append(f'<g transform="translate(0,52)">{"".join(cabeza)}</g>')

    # 7. marco del arco por delante
    capas.append(arco_figura(palo))

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
      {defs_comunes(palo)}
      {fondo_carta()}
      {marco_carta()}
      {fondo_arco(palo)}
      {''.join(capas)}
      {cinta_svg}
      {indices_svg}
    </svg>"""


def svg_carta_figura(palo: str, valor: int) -> str:
    tipo = FIGURAS[valor]["clave"]
    indices = indice_corner(palo, valor, "sup-izq")
    return _svg_figura_tipo(palo, tipo, indices)


# ---------------------------------------------------------------------------
# Cartas especiales: interrogante y pausa para el café
# ---------------------------------------------------------------------------
def estrella4(x: float, y: float, r: float, relleno: str = GOLD, trazo: str = INK, sw: float = 3.2) -> str:
    """Estrella de cuatro puntas con lados cóncavos (chispa decorativa)."""
    k = 0.22 * r
    return (
        f'<path d="M {x:.1f} {y - r:.1f} Q {x + k:.1f} {y - k:.1f} {x + r:.1f} {y:.1f} '
        f'Q {x + k:.1f} {y + k:.1f} {x:.1f} {y + r:.1f} Q {x - k:.1f} {y + k:.1f} {x - r:.1f} {y:.1f} '
        f'Q {x - k:.1f} {y - k:.1f} {x:.1f} {y - r:.1f} Z" fill="{relleno}" stroke="{trazo}" stroke-width="{sw}" stroke-linejoin="round"/>'
    )


def icono_cafe_esquina(color: str, x: float, y: float, escala: float = 1.3) -> str:
    """Tacita humeante monocolor para los índices de las cartas de café."""
    return f"""
    <g transform="translate({x},{y}) scale({escala})" fill="none" stroke="{color}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M -28 0 H 20 V 22 Q 20 42 -4 42 Q -28 42 -28 22 Z" fill="{color}" fill-opacity="0.14"/>
      <path d="M 20 6 Q 43 4 43 20 Q 43 35 20 33"/>
      <path d="M -44 50 Q 0 61 44 50" stroke-width="6.5"/>
      <path d="M -14 -14 C -25 -26 -8 -33 -14 -45 M 4 -14 C -7 -26 10 -33 4 -45"/>
    </g>"""


def indice_cafe(palo: str, esquina: str = "sup-izq") -> str:
    """Índice de esquina de la carta de café: solo la tacita, sin emblema de palo."""
    info = SUITS[palo]
    g = f'<g>{icono_cafe_esquina(info["index"], 124, 144, 1.32)}</g>'
    if esquina == "sup-izq":
        return g
    return f'<g transform="rotate(180 450 675)">{g}</g>'


def _patron_palo(palo: str) -> str:
    """Patrón con el emblema del palo para rellenar el gran signo de interrogación."""
    return f"""
      <pattern id="patron-palo" width="128" height="128" patternUnits="userSpaceOnUse">
        <rect width="128" height="128" fill="{SUITS[palo]['bg']}"/>
        <path d="M 64 2 L 126 64 L 64 126 L 2 64 Z" fill="none" stroke="{GOLD_LIGHT}" stroke-width="2" opacity="0.32"/>
        <path d="M 64 42 L 86 64 L 64 86 L 42 64 Z" fill="{GOLD_LIGHT}" opacity="0.16"/>
        {icono(palo, 28, 28, 0.52)}
        {icono(palo, 96, 96, 0.52)}
      </pattern>"""


def svg_carta_interrogante(palo: str) -> str:
    """Interrogante gigante relleno con el propio palo (sin emblemas sueltos)."""
    info = SUITS[palo]
    cx, cy, r = 450.0, 705.0, 338.0
    anillo = f"""
    <g>
      <circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{INK}" stroke-width="11"/>
      <circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{GOLD}" stroke-width="6"/>
      <circle cx="{cx}" cy="{cy}" r="{r - 20}" fill="none" stroke="{info['main']}" stroke-width="4.5" stroke-dasharray="2 13" stroke-linecap="round"/>
    </g>"""
    # chispas decorativas (sin emblemas)
    chispas = "".join([
        estrella4(450, 318, 23),
        estrella4(cx - r * 0.72, cy - r * 0.72, 19), estrella4(cx + r * 0.72, cy - r * 0.72, 19),
        estrella4(cx - r * 0.72, cy + r * 0.72, 19), estrella4(cx + r * 0.72, cy + r * 0.72, 19),
        estrella4(184, 690, 14), estrella4(716, 690, 14),
    ])
    # gran signo de interrogación: el relleno ES el palo
    signo = f"""
    <defs>{_patron_palo(palo)}</defs>
    <g font-family="Noto Serif" font-weight="900" font-size="760" text-anchor="middle" stroke-linejoin="round">
      <text x="470" y="1034" fill="{GOLD}" stroke="{INK}" stroke-width="22" paint-order="stroke">?</text>
      <text x="450" y="1010" fill="url(#patron-palo)" stroke="{INK}" stroke-width="22" paint-order="stroke">?</text>
      <text x="450" y="1010" fill="none" stroke="{GOLD_LIGHT}" stroke-width="4.5">?</text>
    </g>"""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
      {defs_comunes(palo)}
      {fondo_carta()}
      {marco_carta()}
      {roseton_fondo()}
      {anillo}
      {chispas}
      {signo}
      {indice_corner(palo, '?', 'sup-izq', con_palo=False)}
    </svg>"""


def _vapor(paths: list[str]) -> str:
    """Volutas de vapor: trazo oscuro exterior y relleno claro interior."""
    return "".join(
        f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="26" stroke-linecap="round"/>'
        f'<path d="{d}" fill="none" stroke="{CREAM}" stroke-width="15" stroke-linecap="round"/>'
        for d in paths
    )


def _granos_cafe(items: list[tuple[float, float, float]]) -> str:
    out = []
    for bx, by, rot in items:
        out.append(
            f'<g transform="translate({bx},{by}) rotate({rot})">'
            f'<ellipse cx="0" cy="0" rx="21" ry="13.5" fill="#7a4a27" stroke="{INK}" stroke-width="4.6"/>'
            f'<path d="M -15 0 C -6 -6 6 6 15 0" fill="none" stroke="#3a1f10" stroke-width="3" stroke-linecap="round"/>'
            f'<path d="M -11 -5 Q -3 -8 4 -6" fill="none" stroke="#b97c45" stroke-width="2.4" stroke-linecap="round" opacity="0.8"/>'
            f'</g>'
        )
    return "".join(out)


def _marco_cafe(palo: str, top_star: bool = True) -> str:
    """Anillo y chispas que enmarcan la ilustración del café (sin emblemas de palo)."""
    info = SUITS[palo]
    cx, cy, r = 450.0, 700.0, 330.0
    anillo = f"""
    <g>
      <circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{INK}" stroke-width="11"/>
      <circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{GOLD}" stroke-width="6"/>
      <circle cx="{cx}" cy="{cy}" r="{r - 20}" fill="none" stroke="{info['main']}" stroke-width="4.5" stroke-dasharray="2 13" stroke-linecap="round"/>
    </g>"""
    deco = (
        estrella4(287, 537, 18) + estrella4(613, 537, 18)
        + estrella4(168, 700, 15) + estrella4(732, 700, 15)
    )
    if top_star:
        deco += estrella4(450, 316, 21)
    return anillo + deco


def _cafe_oro_hero(palo: str) -> str:
    """Café en vajilla de oro: taza y plato dorados con la estrella del oro."""
    vapor = _vapor([
        "M 374 640 C 342 598 396 570 372 530 C 354 502 374 484 366 458",
        "M 450 630 C 408 578 494 548 458 496 C 430 456 470 426 452 386",
        "M 526 640 C 558 598 504 570 528 530 C 546 502 526 484 534 458",
    ])
    # plato-moneda de oro
    plato = f"""
    <ellipse cx="452" cy="914" rx="256" ry="61" fill="{INK}" opacity="0.22"/>
    <ellipse cx="448" cy="906" rx="256" ry="61" fill="{GOLD}" stroke="{INK}" stroke-width="7"/>
    <ellipse cx="448" cy="906" rx="234" ry="51" fill="none" stroke="{GOLD_LIGHT}" stroke-width="7.5" stroke-linecap="round" stroke-dasharray="0.1 17"/>
    <ellipse cx="448" cy="906" rx="196" ry="41" fill="none" stroke="{GOLD_DARK}" stroke-width="4.5"/>
    <ellipse cx="448" cy="906" rx="184" ry="37" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3"/>
    <path d="M 232 888 Q 300 862 362 866" fill="none" stroke="{CREAM}" stroke-width="5.5" stroke-linecap="round" opacity="0.85"/>
    <path d="M 664 888 Q 600 862 538 866" fill="none" stroke="{GOLD_DARK}" stroke-width="4" stroke-linecap="round" opacity="0.55"/>"""
    # asa dorada
    asa = f"""
    <path d="M 590 706 C 694 694 704 818 584 824" fill="none" stroke="{INK}" stroke-width="44" stroke-linecap="round"/>
    <path d="M 590 706 C 694 694 704 818 584 824" fill="none" stroke="{GOLD}" stroke-width="31" stroke-linecap="round"/>
    <path d="M 602 717 C 670 713 680 802 598 814" fill="none" stroke="{GOLD_LIGHT}" stroke-width="6" stroke-linecap="round"/>
    <circle cx="680" cy="761" r="9.5" fill="{CRIMSON}" stroke="{INK}" stroke-width="3.5"/>"""
    # cuerpo de la taza
    taza_path = "M 302 654 C 306 762 330 840 380 864 Q 450 890 520 864 C 570 840 594 762 598 654 Z"
    taza = f"""
    <defs>
      <clipPath id="clip-taza-oro"><path d="{taza_path}"/></clipPath>
    </defs>
    <path d="{taza_path}" fill="{GOLD}" stroke="{INK}" stroke-width="6.5" stroke-linejoin="round"/>
    <g clip-path="url(#clip-taza-oro)">
      <!-- franjas carmesí -->
      <path d="M 288 696 Q 450 746 612 696" fill="none" stroke="{CRIMSON}" stroke-width="17"/>
      <path d="M 288 682 Q 450 732 612 682" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.2"/>
      <path d="M 288 712 Q 450 762 612 712" fill="none" stroke="{GOLD_DARK}" stroke-width="3.2"/>
      <path d="M 314 838 Q 450 896 586 838" fill="none" stroke="{CRIMSON}" stroke-width="14"/>
      <path d="M 318 826 Q 450 884 582 826" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.2"/>
      <path d="M 310 850 Q 450 908 590 850" fill="none" stroke="{GOLD_DARK}" stroke-width="3.2"/>
      <!-- luces y sombras -->
      <path d="M 346 660 C 344 738 356 808 388 848" fill="none" stroke="{GOLD_LIGHT}" stroke-width="11" stroke-linecap="round" opacity="0.8"/>
      <path d="M 548 700 C 562 768 542 832 508 860" fill="none" stroke="{GOLD_DARK}" stroke-width="9" stroke-linecap="round" opacity="0.55"/>
    </g>
    <!-- estrella de ocho puntas del oro, en carmesí -->
    <polygon points="{polos(450, 790, 52, 23, 8)}" fill="{CRIMSON}" stroke="{INK}" stroke-width="5.5" stroke-linejoin="round"/>
    <circle cx="450" cy="790" r="10" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="3.4"/>
    <circle cx="450" cy="790" r="3.4" fill="{CRIMSON}" stroke="{INK}" stroke-width="1.6"/>"""
    # borde y café
    borde = f"""
    <ellipse cx="450" cy="654" rx="150" ry="37" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="6.2"/>
    <ellipse cx="450" cy="654" rx="149" ry="36" fill="none" stroke="{GOLD}" stroke-width="4.5"/>
    <ellipse cx="450" cy="655" rx="128" ry="27" fill="#5a3018" stroke="{INK}" stroke-width="4.6"/>
    <ellipse cx="450" cy="657" rx="114" ry="21" fill="none" stroke="#b97c45" stroke-width="4.5" opacity="0.9"/>
    <path d="M 380 650 C 412 634 488 668 522 649" fill="none" stroke="#d9a36a" stroke-width="4" stroke-linecap="round" opacity="0.75"/>
    <path d="M 450 640 C 432 656 434 668 450 678 C 466 668 468 656 450 640 Z" fill="#f3e2c2" opacity="0.92"/>"""
    granos = _granos_cafe([(608, 922, -24), (650, 902, 22), (636, 946, 6)])
    return vapor + plato + asa + taza + borde + granos


def _cafe_copa_hero(palo: str) -> str:
    """Café servido en una gran copa dorada: el café es la copa."""
    vapor = _vapor([
        "M 372 524 C 334 478 394 448 366 404 C 348 376 370 354 360 326",
        "M 450 514 C 404 462 492 430 456 380 C 432 344 466 324 452 300",
        "M 528 524 C 566 478 506 448 534 404 C 552 376 530 354 540 326",
    ])
    plato = f"""
    <ellipse cx="452" cy="916" rx="256" ry="60" fill="{INK}" opacity="0.22"/>
    <ellipse cx="448" cy="906" rx="256" ry="60" fill="{CREAM}" stroke="{INK}" stroke-width="6.5"/>
    <ellipse cx="448" cy="906" rx="198" ry="44" fill="none" stroke="{GOLD}" stroke-width="5.5"/>
    <ellipse cx="448" cy="909" rx="170" ry="35" fill="none" stroke="{GOLD_DARK}" stroke-width="2.4" opacity="0.8"/>
    <path d="M 230 888 Q 300 864 362 868" fill="none" stroke="#fff8e8" stroke-width="4.5" stroke-linecap="round" opacity="0.85"/>"""
    cuchara = f"""
    <g>
      <path d="M 280 930 L 206 897" fill="none" stroke="{INK}" stroke-width="17" stroke-linecap="round"/>
      <path d="M 280 930 L 206 897" fill="none" stroke="{GOLD}" stroke-width="10" stroke-linecap="round"/>
      <ellipse cx="190" cy="890" rx="28" ry="15.5" transform="rotate(-24 190 890)" fill="{GOLD}" stroke="{INK}" stroke-width="5"/>
      <ellipse cx="188" cy="888" rx="15" ry="7" transform="rotate(-24 188 888)" fill="{GOLD_LIGHT}" opacity="0.85"/>
    </g>"""
    granos = _granos_cafe([(612, 922, -24), (654, 902, 22), (640, 946, 6)])
    # pie de la copa
    pie = f"""
    <ellipse cx="452" cy="902" rx="142" ry="27" fill="{INK}" opacity="0.20"/>
    <path d="M 392 842 C 372 870 334 884 298 890 Q 316 924 450 936 Q 584 924 602 890 C 566 884 528 870 508 842 Z" fill="{GOLD}" stroke="{INK}" stroke-width="6.5" stroke-linejoin="round"/>
    <path d="M 326 896 Q 450 930 574 896" fill="none" stroke="{GOLD_LIGHT}" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M 352 886 Q 450 912 548 886" fill="none" stroke="{GOLD_DARK}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>"""
    # fuste y nudo
    fuste = f"""
    <path d="M 424 740 L 434 854 L 466 854 L 476 740 Z" fill="{GOLD}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M 438 760 V 838" fill="none" stroke="{GOLD_LIGHT}" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="450" cy="802" rx="54" ry="25" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="6"/>
    <ellipse cx="450" cy="802" rx="40" ry="17" fill="none" stroke="{GOLD_DARK}" stroke-width="3"/>
    <circle cx="450" cy="802" r="10.5" fill="{CRIMSON}" stroke="{INK}" stroke-width="3.5"/>
    <circle cx="450" cy="802" r="3.4" fill="{GOLD_LIGHT}"/>"""
    # cáliz
    caliz_path = "M 282 534 C 284 640 330 716 420 742 Q 450 750 480 742 C 570 716 616 640 618 534 Z"
    caliz = f"""
    <defs>
      <clipPath id="clip-caliz"><path d="{caliz_path}"/></clipPath>
    </defs>
    <path d="{caliz_path}" fill="{GOLD}" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>
    <g clip-path="url(#clip-caliz)">
      <path d="M 308 556 C 312 636 352 700 414 728" fill="none" stroke="{GOLD_LIGHT}" stroke-width="11" stroke-linecap="round" opacity="0.88"/>
      <path d="M 590 556 C 586 636 550 700 494 730" fill="none" stroke="{GOLD_DARK}" stroke-width="9" stroke-linecap="round" opacity="0.58"/>
      <path d="M 296 592 Q 450 640 604 592" fill="none" stroke="{GOLD_DARK}" stroke-width="4.6"/>
      <path d="M 306 614 Q 450 660 594 614" fill="none" stroke="{GOLD_DARK}" stroke-width="3.6"/>
    </g>
    <!-- pedrería del cáliz -->
    <path d="M 450 616 L 464 633 L 450 650 L 436 633 Z" fill="{CRIMSON}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="450" cy="633" r="4" fill="{GOLD_LIGHT}"/>
    <path d="M 364 598 L 375 609 L 364 620 L 353 609 Z M 536 598 L 547 609 L 536 620 L 525 609 Z" fill="{CRIMSON}" stroke="{INK}" stroke-width="3.6" stroke-linejoin="round"/>
    <circle cx="322" cy="580" r="5" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.4"/>
    <circle cx="390" cy="578" r="5" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.4"/>
    <circle cx="510" cy="578" r="5" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.4"/>
    <circle cx="578" cy="580" r="5" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.4"/>"""
    # borde y café
    borde = f"""
    <ellipse cx="450" cy="534" rx="170" ry="43" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="6.5"/>
    <ellipse cx="450" cy="534" rx="169" ry="42" fill="none" stroke="{GOLD}" stroke-width="4.5"/>
    <ellipse cx="450" cy="535" rx="140" ry="30" fill="#5a3018" stroke="{INK}" stroke-width="4.8"/>
    <ellipse cx="450" cy="537" rx="124" ry="23" fill="none" stroke="#b97c45" stroke-width="4.8" opacity="0.9"/>
    <path d="M 376 530 C 410 512 490 552 524 530" fill="none" stroke="#d9a36a" stroke-width="4.2" stroke-linecap="round" opacity="0.78"/>
    <path d="M 450 519 C 430 537 432 552 450 564 C 468 552 470 537 450 519 Z" fill="#f3e2c2" opacity="0.92"/>"""
    return vapor + plato + cuchara + granos + pie + fuste + caliz + borde


def _cafe_espada_hero(palo: str) -> str:
    """Café de espadas: taza azul sobre un plato-escudo con una espada descansando delante."""
    vapor = _vapor([
        "M 372 640 C 340 598 394 570 370 530 C 352 502 372 484 364 458",
        "M 450 630 C 408 578 494 548 458 496 C 430 456 470 426 452 386",
        "M 528 640 C 560 598 506 570 530 530 C 548 502 528 484 536 458",
    ])
    # plato-escudo: borde azul con remaches dorados y centro de acero
    remaches = []
    for i in range(12):
        a = math.radians(i * 30 + 15)
        rx = 448 + 237 * math.cos(a)
        ry = 906 + 53 * math.sin(a)
        remaches.append(f'<circle cx="{rx:.1f}" cy="{ry:.1f}" r="4.5" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.2"/>')
    plato = f"""
    <ellipse cx="452" cy="914" rx="256" ry="60" fill="{INK}" opacity="0.22"/>
    <ellipse cx="448" cy="906" rx="256" ry="60" fill="{INDIGO_DARK}" stroke="{INK}" stroke-width="7"/>
    <ellipse cx="448" cy="906" rx="214" ry="47" fill="{STEEL_LIGHT}" stroke="{GOLD}" stroke-width="5"/>
    <ellipse cx="448" cy="906" rx="176" ry="36" fill="none" stroke="{INDIGO}" stroke-width="5.5"/>
    <path d="M 252 890 Q 310 868 360 872" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.9"/>
    {''.join(remaches)}"""
    asa = f"""
    <path d="M 590 706 C 694 694 704 818 584 824" fill="none" stroke="{INK}" stroke-width="44" stroke-linecap="round"/>
    <path d="M 590 706 C 694 694 704 818 584 824" fill="none" stroke="{STEEL}" stroke-width="31" stroke-linecap="round"/>
    <path d="M 602 717 C 670 713 680 802 598 814" fill="none" stroke="{GOLD}" stroke-width="6" stroke-linecap="round"/>
    <circle cx="680" cy="761" r="9" fill="{GOLD}" stroke="{INK}" stroke-width="3.5"/>
    <circle cx="680" cy="761" r="3" fill="{CRIMSON}"/>"""
    taza_path = "M 302 654 C 306 762 330 840 380 864 Q 450 890 520 864 C 570 840 594 762 598 654 Z"
    taza = f"""
    <defs>
      <clipPath id="clip-taza-espada"><path d="{taza_path}"/></clipPath>
    </defs>
    <path d="{taza_path}" fill="{INDIGO}" stroke="{INK}" stroke-width="6.5" stroke-linejoin="round"/>
    <g clip-path="url(#clip-taza-espada)">
      <!-- franjas doradas -->
      <path d="M 288 696 Q 450 746 612 696" fill="none" stroke="{GOLD}" stroke-width="16"/>
      <path d="M 288 682 Q 450 732 612 682" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.4"/>
      <path d="M 288 712 Q 450 762 612 712" fill="none" stroke="{GOLD_DARK}" stroke-width="3.2"/>
      <path d="M 314 838 Q 450 896 586 838" fill="none" stroke="{GOLD}" stroke-width="13"/>
      <path d="M 318 826 Q 450 884 582 826" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.2"/>
      <!-- reflejos y nervaduras de acero -->
      <path d="M 344 662 C 342 738 354 806 386 846" fill="none" stroke="{STEEL_LIGHT}" stroke-width="9" stroke-linecap="round" opacity="0.5"/>
      <path d="M 400 764 C 402 806 410 838 424 858 M 500 764 C 498 806 490 838 476 858" fill="none" stroke="{STEEL_DARK}" stroke-width="3.4" stroke-linecap="round" opacity="0.6"/>
      <path d="M 356 746 Q 450 778 544 746" fill="none" stroke="{STEEL_LIGHT}" stroke-width="3" stroke-linecap="round" opacity="0.45"/>
      <!-- pequeños roeles de acero sobre la banda inferior -->
      <circle cx="366" cy="836" r="4.2" fill="{STEEL_LIGHT}" stroke="{INK}" stroke-width="2"/>
      <circle cx="408" cy="849" r="4.2" fill="{STEEL_LIGHT}" stroke="{INK}" stroke-width="2"/>
      <circle cx="492" cy="849" r="4.2" fill="{STEEL_LIGHT}" stroke="{INK}" stroke-width="2"/>
      <circle cx="534" cy="836" r="4.2" fill="{STEEL_LIGHT}" stroke="{INK}" stroke-width="2"/>
    </g>"""
    borde = f"""
    <ellipse cx="450" cy="654" rx="150" ry="37" fill="{STEEL_LIGHT}" stroke="{INK}" stroke-width="6.2"/>
    <ellipse cx="450" cy="654" rx="149" ry="36" fill="none" stroke="{GOLD}" stroke-width="4.5"/>
    <ellipse cx="450" cy="655" rx="128" ry="27" fill="#5a3018" stroke="{INK}" stroke-width="4.6"/>
    <ellipse cx="450" cy="657" rx="114" ry="21" fill="none" stroke="#b97c45" stroke-width="4.5" opacity="0.9"/>
    <path d="M 380 650 C 412 634 488 668 522 649" fill="none" stroke="#d9a36a" stroke-width="4" stroke-linecap="round" opacity="0.75"/>
    <path d="M 450 640 C 432 656 434 668 450 678 C 466 668 468 656 450 640 Z" fill="#f3e2c2" opacity="0.92"/>"""
    # espada completa descansando en diagonal sobre el plato, con la punta a la izquierda
    espada = f"""
    <g transform="translate(480,916) rotate(-6) scale(1.12)">
      <path d="M -218 0 L -188 -25 L 20 -21 L 20 21 L -188 25 Z" fill="{STEEL}" stroke="{INK}" stroke-width="5.6" stroke-linejoin="round"/>
      <path d="M -207 0 L 18 0" fill="none" stroke="{STEEL_DARK}" stroke-width="3.8"/>
      <path d="M -186 -14 L 10 -12" fill="none" stroke="{STEEL_LIGHT}" stroke-width="4.4" stroke-linecap="round"/>
      <path d="M 24 -34 Q 38 -24 33 -10 L 25 -7 L 25 7 L 33 10 Q 38 24 24 34 Q 41 33 44 12 L 44 -12 Q 41 -33 24 -34 Z" fill="{GOLD}" stroke="{INK}" stroke-width="5.6" stroke-linejoin="round"/>
      <circle cx="35" cy="0" r="5.4" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.6"/>
      <rect x="42" y="-8.5" width="64" height="17" rx="4" fill="{CRIMSON}" stroke="{INK}" stroke-width="5"/>
      <path d="M 56 -8 V 8 M 70 -8 V 8 M 84 -8 V 8" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="116" cy="0" r="13" fill="{GOLD}" stroke="{INK}" stroke-width="5"/>
      <circle cx="116" cy="0" r="4.8" fill="{CRIMSON}" stroke="{INK}" stroke-width="2.4"/>
      <circle cx="113.5" cy="-2.5" r="1.4" fill="{GOLD_LIGHT}"/>
    </g>"""
    granos = _granos_cafe([(642, 874, 16), (664, 892, -18), (616, 864, -6)])
    return vapor + plato + asa + taza + borde + espada + granos


def _cafe_basto_hero(palo: str) -> str:
    """Café en basto: jarro de madera con asa de rama, aros dorados y hojas."""
    vapor = _vapor([
        "M 374 640 C 342 598 396 570 372 530 C 354 502 374 484 366 458",
        "M 450 630 C 408 578 494 548 458 496 C 430 456 470 426 452 386",
        "M 526 640 C 558 598 504 570 528 530 C 546 502 526 484 534 458",
    ])
    # rodaja de madera como plato
    plato = f"""
    <ellipse cx="452" cy="914" rx="252" ry="58" fill="{INK}" opacity="0.22"/>
    <ellipse cx="448" cy="906" rx="252" ry="58" fill="{WOOD_DARK}" stroke="{INK}" stroke-width="7"/>
    <ellipse cx="448" cy="906" rx="235" ry="52" fill="{WOOD_LIGHT}" stroke="{INK}" stroke-width="4.5"/>
    <ellipse cx="448" cy="906" rx="196" ry="42" fill="none" stroke="{WOOD_DARK}" stroke-width="4"/>
    <ellipse cx="448" cy="906" rx="158" ry="33" fill="none" stroke="{WOOD_DARK}" stroke-width="3" opacity="0.85"/>
    <ellipse cx="448" cy="906" rx="120" ry="24" fill="none" stroke="{WOOD_DARK}" stroke-width="2.5" opacity="0.7"/>
    <path d="M 228 886 Q 300 860 362 864" fill="none" stroke="#f0c88c" stroke-width="5" stroke-linecap="round" opacity="0.8"/>"""
    # asa de rama con nudo y hoja
    asa = f"""
    <path d="M 584 708 C 706 692 718 826 580 826" fill="none" stroke="{INK}" stroke-width="52" stroke-linecap="round"/>
    <path d="M 584 708 C 706 692 718 826 580 826" fill="none" stroke="{WOOD}" stroke-width="38" stroke-linecap="round"/>
    <path d="M 602 718 C 680 712 688 806 596 818" fill="none" stroke="{WOOD_LIGHT}" stroke-width="7" stroke-linecap="round" opacity="0.9"/>
    <path d="M 626 704 Q 650 700 668 730 M 634 820 Q 654 808 662 790" fill="none" stroke="{WOOD_DARK}" stroke-width="3.4" stroke-linecap="round" opacity="0.8"/>
    <ellipse cx="680" cy="752" rx="11" ry="7" transform="rotate(20 680 752)" fill="{WOOD_DARK}" stroke="{INK}" stroke-width="4"/>
    <ellipse cx="674" cy="790" rx="9" ry="6" transform="rotate(-25 674 790)" fill="{WOOD_DARK}" stroke="{INK}" stroke-width="4"/>
    <path d="M 668 714 Q 710 688 744 706 Q 720 730 674 726 Z" fill="{GREEN}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M 680 717 Q 712 704 734 706" fill="none" stroke="{GREEN_DARK}" stroke-width="2.8" stroke-linecap="round"/>"""
    # cuerpo de duelas
    taza_path = "M 310 654 C 314 760 336 838 382 864 Q 450 890 518 864 C 564 838 586 760 590 654 Z"
    taza = f"""
    <defs>
      <clipPath id="clip-taza-basto"><path d="{taza_path}"/></clipPath>
    </defs>
    <path d="{taza_path}" fill="{WOOD}" stroke="{INK}" stroke-width="6.5" stroke-linejoin="round"/>
    <g clip-path="url(#clip-taza-basto)">
      <!-- duelas -->
      <path d="M 362 658 C 360 738 366 812 386 856 M 406 664 C 404 746 408 820 424 868 M 450 668 V 880 M 494 664 C 496 746 492 820 476 868 M 538 658 C 540 738 534 812 514 856" fill="none" stroke="{WOOD_DARK}" stroke-width="5"/>
      <!-- vetas -->
      <path d="M 330 706 Q 338 744 330 786 M 378 706 Q 386 746 378 790 M 424 712 Q 432 756 424 806 M 470 716 Q 462 758 470 806 M 516 706 Q 508 746 516 790 M 560 706 Q 552 744 560 786" fill="none" stroke="{WOOD_DARK}" stroke-width="2.6" stroke-linecap="round" opacity="0.65"/>
      <ellipse cx="429" cy="770" rx="6" ry="9" fill="{WOOD_DARK}" stroke="{INK}" stroke-width="2.4" opacity="0.85"/>
      <ellipse cx="555" cy="742" rx="5" ry="8" fill="{WOOD_DARK}" stroke="{INK}" stroke-width="2.4" opacity="0.85"/>
      <!-- luces -->
      <path d="M 338 668 C 338 742 350 806 380 844" fill="none" stroke="{WOOD_LIGHT}" stroke-width="10" stroke-linecap="round" opacity="0.8"/>
      <!-- aros dorados -->
      <path d="M 296 700 Q 450 748 604 700" fill="none" stroke="{INK}" stroke-width="20"/>
      <path d="M 296 700 Q 450 748 604 700" fill="none" stroke="{GOLD}" stroke-width="13"/>
      <path d="M 298 689 Q 450 737 602 689" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M 314 834 Q 450 890 586 834" fill="none" stroke="{INK}" stroke-width="20"/>
      <path d="M 314 834 Q 450 890 586 834" fill="none" stroke="{GOLD}" stroke-width="13"/>
      <path d="M 316 823 Q 450 879 584 823" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3.4" stroke-linecap="round"/>
    </g>
    <!-- remaches de los aros -->
    <circle cx="380" cy="718" r="4.6" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.4"/>
    <circle cx="450" cy="728" r="4.6" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.4"/>
    <circle cx="520" cy="718" r="4.6" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.4"/>
    <circle cx="390" cy="847" r="4.6" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.4"/>
    <circle cx="450" cy="858" r="4.6" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.4"/>
    <circle cx="510" cy="847" r="4.6" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.4"/>"""
    # borde de madera y café
    borde = f"""
    <ellipse cx="450" cy="654" rx="145" ry="37" fill="{WOOD_LIGHT}" stroke="{INK}" stroke-width="6.5"/>
    <ellipse cx="450" cy="654" rx="144" ry="36" fill="none" stroke="{GOLD}" stroke-width="4.8"/>
    <ellipse cx="450" cy="655" rx="122" ry="26" fill="#5a3018" stroke="{INK}" stroke-width="4.6"/>
    <ellipse cx="450" cy="657" rx="106" ry="20" fill="none" stroke="#b97c45" stroke-width="4.4" opacity="0.9"/>
    <path d="M 386 650 C 412 636 488 666 514 650" fill="none" stroke="#d9a36a" stroke-width="4" stroke-linecap="round" opacity="0.75"/>
    <path d="M 450 641 C 433 656 435 668 450 677 C 465 668 467 656 450 641 Z" fill="#f3e2c2" opacity="0.92"/>"""
    # hojas de basto brotando del borde
    hojas = f"""
    <path d="M 318 664 Q 270 638 242 656 Q 268 684 318 674 Z" fill="{GREEN}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M 306 668 Q 274 654 250 656" fill="none" stroke="{GREEN_DARK}" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M 326 644 Q 300 606 270 604 Q 278 640 316 654 Z" fill="{GREEN_LIGHT}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M 318 646 Q 296 622 276 612" fill="none" stroke="{GREEN_DARK}" stroke-width="2.8" stroke-linecap="round"/>"""
    granos = _granos_cafe([(608, 922, -24), (650, 902, 22), (636, 946, 6)])
    return vapor + plato + asa + taza + borde + hojas + granos


def svg_carta_cafe(palo: str) -> str:
    """Carta de pausa para el café: el café mismo encarna el palo (sin emblemas sueltos)."""
    heroes = {
        "oros": _cafe_oro_hero,
        "copas": _cafe_copa_hero,
        "espadas": _cafe_espada_hero,
        "bastos": _cafe_basto_hero,
    }
    hero = heroes[palo](palo)
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
      {defs_comunes(palo)}
      {fondo_carta()}
      {marco_carta()}
      {roseton_fondo()}
      {_marco_cafe(palo, top_star=(palo != "copas"))}
      {hero}
      {indice_cafe(palo, 'sup-izq')}
    </svg>"""


ESPECIALES = {
    "interrogante": {"titulo": "Interrogante", "svg": svg_carta_interrogante},
    "pausa_cafe": {"titulo": "Pausa para el café", "svg": svg_carta_cafe},
}


def svg_carta(palo: str, valor: int) -> str:
    if valor in VALORES_PALO:
        return svg_carta_palo(palo, valor)
    return svg_carta_figura(palo, valor)


# ---------------------------------------------------------------------------
# Rasterizado y envejecido del papel
# ---------------------------------------------------------------------------
def rasterizar(svg: str) -> Image.Image:
    proc = subprocess.run(
        ["rsvg-convert", "-w", str(W), "-h", str(H), "-f", "png"],
        input=svg.encode("utf-8"),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"rsvg-convert falló: {proc.stderr.decode('utf-8', 'replace')}")
    img = Image.open(io.BytesIO(proc.stdout))
    img.load()
    return img.convert("RGBA")


_textura_cache: dict = {}


def textura_papel(seed: int) -> np.ndarray:
    """Factor multiplicativo RGB (H,W,3) de papel envejecido, cacheado por semilla."""
    if seed in _textura_cache:
        return _textura_cache[seed]
    rng = np.random.default_rng(seed)
    # manchas de baja frecuencia
    low = rng.normal(0.0, 1.0, (H // 36 + 2, W // 36 + 2)).astype(np.float32)
    low_u8 = ((low - low.min()) / (low.max() - low.min()) * 255).astype(np.uint8)
    low_img = Image.fromarray(low_u8, "L").resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(22))
    low = np.asarray(low_img, dtype=np.float32)
    low = (low - low.mean()) / (low.std() + 1e-6)

    # fibras horizontales y verticales muy suaves
    fiber_h = np.asarray(Image.fromarray(rng.normal(0, 1, (H // 3, W // 40)).astype(np.float32)).resize((W, H), Image.BICUBIC))
    fiber_v = np.asarray(Image.fromarray(rng.normal(0, 1, (H // 40, W // 3)).astype(np.float32)).resize((W, H), Image.BICUBIC))
    fiber = 0.35 * fiber_h + 0.25 * fiber_v
    fiber = np.clip(fiber, -2.5, 2.5)

    # grano fino
    grain = rng.normal(0.0, 1.0, (H, W)).astype(np.float32)

    factor = 1.0 + 0.020 * low + 0.012 * fiber + 0.012 * grain
    factor = factor[..., None]

    # viñeta cálida en los bordes
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dx = np.minimum(xx, W - 1 - xx) / (W * 0.5)
    dy = np.minimum(yy, H - 1 - yy) / (H * 0.5)
    borde = np.clip(np.minimum(dx, dy) / 0.10, 0, 1)  # 0 en el borde, 1 hacia dentro
    vignette = 1.0 - 0.15 * (1.0 - borde) ** 1.7
    vignette = vignette[..., None]

    # tinte sepia muy leve hacia los bordes
    sepia = np.ones((H, W, 3), dtype=np.float32)
    sepia[..., 2] = 1.0 - 0.07 * (1.0 - borde) ** 1.5
    sepia[..., 1] = 1.0 - 0.025 * (1.0 - borde) ** 1.5

    tex = factor * vignette * sepia

    # motas de oxidación (foxing) cerca de los bordes
    fox = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(fox)
    for _ in range(26):
        side = rng.integers(0, 4)
        if side == 0:
            x, y = rng.uniform(20, W - 20), rng.uniform(20, 120)
        elif side == 1:
            x, y = rng.uniform(20, W - 20), rng.uniform(H - 120, H - 20)
        elif side == 2:
            x, y = rng.uniform(20, 110), rng.uniform(20, H - 20)
        else:
            x, y = rng.uniform(W - 110, W - 20), rng.uniform(20, H - 20)
        r = rng.uniform(1.2, 5.0)
        a = int(rng.uniform(20, 60))
        d.ellipse((x - r, y - r * rng.uniform(0.6, 1.2), x + r, y + r * rng.uniform(0.6, 1.2)), fill=a)
    fox = fox.filter(ImageFilter.GaussianBlur(2.2))
    fox_arr = np.asarray(fox, dtype=np.float32) / 255.0
    tex = tex * (1.0 - np.array([0.75, 0.55, 0.32], dtype=np.float32) * fox_arr[..., None] * 0.85)

    _textura_cache[seed] = tex
    return tex


def mascara_redondeada() -> np.ndarray:
    m = Image.new("L", (W * 2, H * 2), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, W * 2 - 1, H * 2 - 1), radius=38 * 2, fill=255)
    return np.asarray(m.resize((W, H), Image.LANCZOS), dtype=np.float32) / 255.0


_MASCARA = None


def envejecer(img: Image.Image, seed: int) -> Image.Image:
    global _MASCARA
    if _MASCARA is None:
        _MASCARA = mascara_redondeada()
    if img.width != W or img.height != H:
        raise RuntimeError(f"Tamaño inesperado: {img.size}")
    arr = np.asarray(img.convert("RGBA"), dtype=np.float32)
    rgb = arr[..., :3]
    alpha = arr[..., 3] / 255.0
    rgb = rgb * textura_papel(seed)
    rgb = np.clip(rgb, 0, 255).astype(np.uint8)
    out = np.dstack([rgb, (np.clip(alpha * _MASCARA, 0, 1) * 255).astype(np.uint8)])
    return Image.fromarray(out, "RGBA")


TAMANOS_VARIANTES = ((384, 576), (256, 384))


def guardar_webp(nombre: str, img: Image.Image) -> Path:
    """Reduce la carta a 480x720 y guarda sus variantes responsivas en public/cartas/webp."""
    DIR_WEBP.mkdir(parents=True, exist_ok=True)
    rgba = img.convert("RGBA")
    salida = DIR_WEBP / f"{nombre}.webp"
    rgba.resize((480, 720), Image.LANCZOS).save(salida, "WEBP", quality=80, method=4)
    for ancho, alto in TAMANOS_VARIANTES:
        rgba.resize((ancho, alto), Image.LANCZOS).save(
            DIR_WEBP / f"{nombre}-{ancho}.webp", "WEBP", quality=75, method=4
        )
    return salida


def generar_carta(palo: str, valor: int) -> Path:
    svg = svg_carta(palo, valor)
    seed = 1000 + list(SUITS).index(palo) * 100 + valor
    return guardar_webp(f"{palo}_{valor:03d}", envejecer(rasterizar(svg), seed))


# ---------------------------------------------------------------------------
# Dorso común para todas las cartas
# ---------------------------------------------------------------------------
def svg_dorso() -> str:
    """Dorso común en verde, simétrico (180°): solo fondo, borde y roseta central."""
    cx, cy = 450.0, 675.0
    BG_OSCURO = "#0f2418"
    BG_CAMPO = "#1b3a29"
    VERDE_BANDA = "#2f5f3f"
    VERDE_ESTRELLA = "#34704a"
    VERDE_CLARO = "#8fbf7a"
    VERDE_MARCO = "#3f7550"

    # ---- gran medallón central ----
    rayos = []
    for i in range(24):
        a = i * 15.0 - 90.0
        r2 = 204 if i % 2 == 0 else 184
        rayos.append(
            f'<path d="{rayo(cx, cy, 86, r2, a - 3.6, a + 3.6)}" fill="{GOLD}" stroke="{INK}" stroke-width="2.4" stroke-linejoin="round"/>'
        )
    adorno_banda = []
    for i in range(16):
        a = math.radians(i * 22.5)
        ox, oy = cx + 241 * math.cos(a), cy + 241 * math.sin(a)
        if i % 2 == 0:
            adorno_banda.append(
                f'<polygon points="{polos(ox, oy, 11.5, 4.8, 8, math.degrees(a))}" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.4"/>'
            )
        else:
            adorno_banda.append(
                f'<circle cx="{ox:.1f}" cy="{oy:.1f}" r="5.2" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="2.2"/>'
            )

    central = f"""
      <circle cx="{cx}" cy="{cy}" r="272" fill="{BG_OSCURO}" stroke="{INK}" stroke-width="11"/>
      <circle cx="{cx}" cy="{cy}" r="272" fill="none" stroke="{GOLD}" stroke-width="5"/>
      <!-- banda verde con estrellas y puntos dorados -->
      <circle cx="{cx}" cy="{cy}" r="257" fill="{VERDE_BANDA}" stroke="{INK}" stroke-width="8"/>
      <circle cx="{cx}" cy="{cy}" r="247" fill="none" stroke="{GOLD_LIGHT}" stroke-width="2.4" stroke-dasharray="2 9" stroke-linecap="round" opacity="0.9"/>
      <circle cx="{cx}" cy="{cy}" r="228" fill="none" stroke="{GOLD}" stroke-width="4.5"/>
      {''.join(adorno_banda)}
      <!-- campo interior -->
      <circle cx="{cx}" cy="{cy}" r="221" fill="{INK}"/>
      <circle cx="{cx}" cy="{cy}" r="213" fill="#183425" stroke="{GOLD}" stroke-width="6"/>
      {''.join(rayos)}
      <circle cx="{cx}" cy="{cy}" r="88" fill="{BG_OSCURO}" stroke="{GOLD}" stroke-width="5"/>
      <!-- estrella de ocho puntas en capas -->
      <polygon points="{polos(cx, cy, 168, 62, 8, -90)}" fill="{GOLD}" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>
      <polygon points="{polos(cx, cy, 124, 48, 8, -67.5)}" fill="{VERDE_ESTRELLA}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>
      <polygon points="{polos(cx, cy, 80, 32, 8, -90)}" fill="{GOLD_LIGHT}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="{cx}" cy="{cy}" r="44" fill="{VERDE_BANDA}" stroke="{INK}" stroke-width="4.5"/>
      <circle cx="{cx}" cy="{cy}" r="35" fill="none" stroke="{GOLD_LIGHT}" stroke-width="3"/>
      <polygon points="{polos(cx, cy, 27, 11.5, 8, -90)}" fill="{GOLD}" stroke="{INK}" stroke-width="3.2" stroke-linejoin="round"/>
      <circle cx="{cx}" cy="{cy}" r="6.2" fill="{VERDE_BANDA}" stroke="{INK}" stroke-width="2.4"/>"""

    # ---- fondo, marco y ensamblaje ----
    defs = f"""
    <defs>
      <clipPath id="clip-carta-dorso">
        <rect x="0" y="0" width="{W}" height="{H}" rx="38" ry="38"/>
      </clipPath>
      <pattern id="patron-dorso" width="74" height="74" patternUnits="userSpaceOnUse">
        <rect width="74" height="74" fill="{BG_CAMPO}"/>
        <path d="M 37 2 L 72 37 L 37 72 L 2 37 Z" fill="none" stroke="{GOLD}" stroke-width="1.6" opacity="0.34"/>
        <path d="M 37 24 L 50 37 L 37 50 L 24 37 Z" fill="{VERDE_CLARO}" opacity="0.24"/>
        <circle cx="37" cy="37" r="3.2" fill="{VERDE_CLARO}" opacity="0.9"/>
        <circle cx="0" cy="0" r="4.2" fill="{GOLD}" opacity="0.5"/>
        <circle cx="74" cy="0" r="4.2" fill="{GOLD}" opacity="0.5"/>
        <circle cx="0" cy="74" r="4.2" fill="{GOLD}" opacity="0.5"/>
        <circle cx="74" cy="74" r="4.2" fill="{GOLD}" opacity="0.5"/>
      </pattern>
    </defs>"""

    fondo = f"""
    <g clip-path="url(#clip-carta-dorso)">
      <rect x="0" y="0" width="{W}" height="{H}" fill="{BG_OSCURO}"/>
      <rect x="80" y="80" width="740" height="1190" rx="8" fill="url(#patron-dorso)"/>
    </g>"""

    marcos = f"""
    <g clip-path="url(#clip-carta-dorso)" fill="none" stroke-linejoin="round">
      <rect x="24" y="24" width="852" height="1302" rx="26" stroke="{INK}" stroke-width="10"/>
      <rect x="24" y="24" width="852" height="1302" rx="26" stroke="{GOLD}" stroke-width="5.5"/>
      <rect x="42" y="42" width="816" height="1266" rx="21" stroke="{VERDE_MARCO}" stroke-width="7"/>
      <rect x="54" y="54" width="792" height="1242" rx="17" stroke="{GOLD}" stroke-width="2.6"/>
      <rect x="70" y="70" width="760" height="1210" rx="12" stroke="{GOLD}" stroke-width="5"/>
      <rect x="80" y="80" width="740" height="1190" rx="8" stroke="{INK}" stroke-width="9"/>
      <rect x="80" y="80" width="740" height="1190" rx="8" stroke="{GOLD}" stroke-width="3.6"/>
    </g>"""

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
      {defs}
      {fondo}
      {marcos}
      <g transform="translate(450,675) scale(1.05) translate(-450,-675)">
        {central}
      </g>
    </svg>"""


def generar_dorso() -> Path:
    return guardar_webp("dorso_comun", envejecer(rasterizar(svg_dorso()), 9001))


def generar_especial(palo: str, clave: str) -> Path:
    svg = ESPECIALES[clave]["svg"](palo)
    seed = 5000 + list(SUITS).index(palo) * 100 + (0 if clave == "interrogante" else 50)
    return guardar_webp(f"{palo}_{clave}", envejecer(rasterizar(svg), seed))


# ---------------------------------------------------------------------------
# Cartas de tallas de camiseta (Bastos): figuras de corte con índice de talla
# ---------------------------------------------------------------------------

# Las 7 tallas reutilizan las 7 figuras de corte existentes, de menor a mayor
# rango (XS = Sota, la figura más sencilla; XXXL = Gran Monarca).
FIGURAS_TALLAS = [
    ("xs", "XS", "sota"),
    ("s", "S", "caballo"),
    ("m", "M", "reina"),
    ("l", "L", "rey"),
    ("xl", "XL", "emperador"),
    ("xxl", "XXL", "emperatriz"),
    ("xxxl", "XXXL", "gran_monarca"),
]


def _indice_talla(palo: str, etiqueta: str) -> str:
    """Índice superior izquierdo: emblema del palo a la izquierda y talla grande a su derecha."""
    info = SUITS[palo]
    color = info["index"]
    n = str(etiqueta)
    # Mismo cuerpo de letra para todas las tallas, también XXL y XXXL.
    fs, ty = 122, 188
    sello = icono(palo, 120, 146, 1.05)
    texto = (
        f'<text x="186" y="{ty}" text-anchor="start" font-family="Noto Serif" font-weight="900" '
        f'font-size="{fs}" fill="{color}" stroke="{PAPER}" stroke-width="3.0" paint-order="stroke" '
        f'letter-spacing="-2">{n}</text>'
    )
    return f'<g>{sello}{texto}</g>'


def svg_carta_talla(palo: str, etiqueta: str, tipo: str) -> str:
    return _svg_figura_tipo(palo, tipo, _indice_talla(palo, etiqueta))


def generar_talla(palo: str, clave: str, etiqueta: str, tipo: str, indice: int) -> Path:
    svg = svg_carta_talla(palo, etiqueta, tipo)
    return guardar_webp(f"{palo}_{clave}", envejecer(rasterizar(svg), 8100 + indice * 37))


def main() -> int:
    mazos = {
        "oros": (1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233),
        "copas": (1, 2, 3, 5, 8, 13, 20, 40, 100),
        "espadas": (1, 2, 4, 8, 16, 32, 64, 128, 256),
    }

    total = 0
    for palo, valores in mazos.items():
        for valor in valores:
            generar_carta(palo, valor)
            total += 1

    for indice, (clave, etiqueta, tipo) in enumerate(FIGURAS_TALLAS):
        generar_talla("bastos", clave, etiqueta, tipo, indice)
        total += 1

    for palo in SUITS:
        for clave in ("interrogante", "pausa_cafe"):
            generar_especial(palo, clave)
            total += 1

    dorso = generar_dorso()
    print(
        f"Generadas {total} cartas + {dorso.name} en {DIR_WEBP} "
        f"({len(TAMANOS_VARIANTES) + 1} tamaños por carta)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
