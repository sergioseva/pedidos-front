#!/usr/bin/env python3
"""Genera src/iconos.css. Para agregar un icono: sumar 'nombre-fa': 'trazos' a I y correr
   python3 scripts/generar-iconos.py (trazos de un viewBox 24x24, estilo linea)."""
import os
import urllib.parse
C = "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20z"  # circulo
FILE = "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6"
I = {
 'link': "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",
 'search': "M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM21 21l-4.35-4.35",
 'sort': "M8 9l4-4 4 4M8 15l4 4 4-4",
 'sort-asc': "M8 14l4-4 4 4",
 'sort-desc': "M8 10l4 4 4-4",
 'times': "M18 6L6 18M6 6l12 12",
 'save': "M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8",
 'trash': "M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6",
 'plus': "M12 5v14M5 12h14",
 'info-circle': C + "M12 16v-4M12 8h.01",
 'times-circle': C + "M15 9l-6 6M9 9l6 6",
 'pencil': "M17 3a2.85 2.85 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5zM15 5l4 4",
 'edit': "M17 3a2.85 2.85 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5zM15 5l4 4",
 'print': "M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z",
 'exclamation-triangle': "M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01",
 'truck': "M1 3h15v13H1zM16 8h4l3 3v5h-7zM8 18.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0zM21 18.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0z",
 'check': "M20 6L9 17l-5-5",
 'money': "M2 6h20v12H2zM12 15a3 3 0 1 0 0-6a3 3 0 1 0 0 6zM6 12h.01M18 12h.01",
 'check-circle': C + "M9 12l2 2 4-4",
 'book': "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5",
 'shopping-bag': "M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0",
 'upload': "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12",
 'refresh': "M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M3 21v-5h5",
 'file-text': FILE + "M16 13H8M16 17H8M10 9H8",
 'file-text-o': FILE + "M16 13H8M16 17H8M10 9H8",
 'calendar': "M3 4h18v18H3zM16 2v4M8 2v4M3 10h18",
 'shopping-cart': "M3 4h2l2.4 11h10.2L20 8H6.2M9 20h.01M17 20h.01",
 'plus-circle': C + "M12 8v8M8 12h8",
 'handshake-o': "M11 17l2 2a1 1 0 1 0 3-3M14 14l2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4M21 3l1 11h-2M3 3L2 14l6.5 6.5a1 1 0 1 0 3-3M3 4h8",
 'chevron-right': "M9 18l6-6-6-6",
 'chevron-left': "M15 18l-6-6 6-6",
 'bar-chart': "M3 3v18h18M18 17V9M13 17V5M8 17v-3",
 'user-plus': "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8a4 4 0 1 0 0 8zM19 8v6M22 11h-6",
 'user': "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8a4 4 0 1 0 0 8z",
 'undo': "M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3",
 'file-excel-o': FILE + "M9 13l6 6M15 13l-6 6",
 'eye': "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6a3 3 0 1 0 0 6z",
 'cog': "M12 15a3 3 0 1 0 0-6a3 3 0 1 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
 'clipboard': "M9 3h6v3H9zM7 4.5H5V21h14V4.5h-2M9 12h6M9 16h4",
 'building': "M4 2h16v20H4zM9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01",
 'barcode': "M3 5v14M7 5v14M11 5v14M14 5v14M18 5v14M21 5v14",
 'users': "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8a4 4 0 1 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
 'user-circle': C + "M12 13a3 3 0 1 0 0-6a3 3 0 1 0 0 6zM6.2 18.8a7 7 0 0 1 11.6 0",
 'university': "M3 21h18M5 21V10M19 21V10M9.67 21V10M14.33 21V10M2 10l10-7 10 7z",
 'minus-square': "M3 3h18v18H3zM8 12h8",
 'history': "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l4 2",
 'flag-o': "M4 22V4M4 4h13l-2 4 2 4H4",
 'exclamation-circle': C + "M12 8v4M12 16h.01",
 'eraser': "M7 21l-4.3-4.3a1 1 0 0 1 0-1.4l10-10a1 1 0 0 1 1.4 0l5.6 5.6a1 1 0 0 1 0 1.4L11 21M22 21H7M5 11l9 9",
 'clock-o': C + "M12 6v6l4 2",
 'calculator': "M4 2h16v20H4zM8 6h8v4H8zM8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01",
 'briefcase': "M2 7h20v14H2zM16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20",
 'arrow-left': "M19 12H5M12 19l-7-7 7-7",
 'list-alt': "M3 3h18v18H3zM8 8h8M8 12h8M8 16h5",
 'home': "M3 11l9-7 9 7M5 10v10h14V10",
 'list': "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
 'list-ul': "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
 'line-chart': "M3 3v18h18M7 14l4-4 4 4 5-5",
 'minus': "M5 12h14",
 'download': "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
 'arrow-right': "M5 12h14M12 5l7 7-7 7",
 'filter': "M22 3H2l8 9.46V19l4 2v-8.54z",
}
def uri(d):
    svg = f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'><path d='{d}'/></svg>"
    return "url(\"data:image/svg+xml," + urllib.parse.quote(svg, safe=" /:=',.-") + "\")"
names = sorted(I)
out = ['''/* ============================================================
   Iconos de linea (generado; scripts/generar-iconos.py; ver "Iconos" en CLAUDE.md)
   ============================================================
 * Reemplaza en pantalla el dibujo de Font Awesome 4 sin tocar el HTML: cada <i class="fa
 * fa-X"> sigue igual (los tests y los [ngClass] tambien), y aca su ::before deja de ser un
 * caracter de la fuente para ser un trazo SVG usado como mascara, pintado con currentColor
 * (toma el color del texto o del boton). Un fa-X que no este en esta lista se sigue viendo
 * con Font Awesome: un icono nuevo no desaparece, solo desentona.
 *
 * Solo @media screen: los comprobantes impresos no usan iconos, pero la impresion no se toca.
 * Este archivo va despues de font-awesome.min.css y de styles.css en angular.json.
 */
@media screen {
''']
sel = ',\n'.join(f'  body .fa.fa-{n}::before' for n in names)
out.append(sel + ''' {
    content: "";
    display: inline-block;
    width: 1.15em;
    height: 1.15em;
    vertical-align: -0.2em;
    background-color: currentColor;
    -webkit-mask: var(--icono) center / contain no-repeat;
    mask: var(--icono) center / contain no-repeat;
  }
''')
for n in names:
    out.append(f'  body .fa.fa-{n} {{ --icono: {uri(I[n])}; }}')
out.append('''
  /* Los de orden de columna van mas tenues: acompanan al titulo, no compiten con el. */
  body .fa.fa-sort { opacity: 0.45; }
}
''')
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'iconos.css'), 'w').write('\n'.join(out))
print(len(names), 'iconos')
