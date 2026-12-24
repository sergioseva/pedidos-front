import { AfterViewInit, Directive, ElementRef, NgZone, OnDestroy } from '@angular/core';

/** Con mas columnas que esto, en un celular cada fila se muestra como una tarjeta. */
export const COLUMNAS_QUE_ENTRAN = 4;

/** Encabezados que dicen de que se trata la fila: el primero que haya es el titulo de la tarjeta. */
const PRINCIPALES = ['#', 'libro', 'titulo', 'nombre', 'cliente', 'negocio', 'proveedor / distribuidora', 'distribuidora',
  'descripcion', 'detalle', 'cuenta', 'medio de pago'];

/**
 * Prepara las tablas para verse como tarjetas en un celular: le pone a cada celda el nombre de su
 * columna (`data-label`), que el encabezado ya no puede mostrar. Se aplica sola a toda
 * `table.table` (y al detalle de una venta) y no cambia nada por su cuenta: el aspecto esta en styles.css, solo para
 * pantallas chicas.
 */
@Directive({
  selector: 'table.table, table.detalle-items',
  standalone: false
})
export class TablaMovilDirective implements AfterViewInit, OnDestroy {
  private observador: MutationObserver;

  constructor(private el: ElementRef<HTMLTableElement>, private zone: NgZone) { }

  ngAfterViewInit() {
    this.preparar();
    // Las filas llegan despues y cambian con cada busqueda. Afuera de la zona: solo toca atributos.
    this.zone.runOutsideAngular(() => {
      this.observador = new MutationObserver(() => this.preparar());
      this.observador.observe(this.el.nativeElement, { childList: true, subtree: true, characterData: true });
    });
  }

  ngOnDestroy() {
    this.observador?.disconnect();
  }

  private preparar() {
    const tabla = this.el.nativeElement;
    const encabezados = tabla.tHead?.rows[0];
    const nombres: string[] = [];
    Array.from(encabezados?.cells || []).forEach(th => {
      for (let i = 0; i < th.colSpan; i++) {
        nombres.push((th.textContent || '').replace(/\s+/g, ' ').trim());
      }
    });
    tabla.classList.toggle('tabla-tarjetas', nombres.length > COLUMNAS_QUE_ENTRAN);
    if (nombres.length <= COLUMNAS_QUE_ENTRAN) {
      return;
    }
    const principal = this.columnaPrincipal(nombres);
    Array.from(tabla.tHead.rows).forEach(fila => this.prepararEncabezado(fila, nombres));
    [...Array.from(tabla.tBodies), tabla.tFoot].filter(s => !!s).forEach(seccion =>
      Array.from(seccion.rows).forEach(fila => this.prepararFila(fila, nombres, principal)));
  }

  private columnaPrincipal(nombres: string[]): number {
    const simples = nombres.map(n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase());
    const encontrado = PRINCIPALES.map(p => simples.indexOf(p)).find(i => i >= 0);
    return encontrado ?? simples.findIndex(n => !!n);
  }

  /** Del encabezado solo queda lo que se usa: ordenar, filtrar y tildar todo. */
  private prepararEncabezado(fila: HTMLTableRowElement, nombres: string[]) {
    Array.from(fila.cells).forEach((th, i) => {
      const tilde = !!th.querySelector('input[type=checkbox]');
      const campo = !tilde && !!th.querySelector('input, select');
      th.classList.toggle('th-ordena', th.style.cursor === 'pointer');
      th.classList.toggle('th-filtra', campo);
      th.classList.toggle('th-tilda', tilde);
      if (campo) {
        th.setAttribute('data-label', nombres[i]);
      }
    });
  }

  private prepararFila(fila: HTMLTableRowElement, nombres: string[], principal: number) {
    let columna = 0;
    Array.from(fila.cells).forEach(celda => {
      const suelta = celda.colSpan > 1;
      const nombre = suelta ? '' : nombres[columna] || '';
      if (nombre) {
        celda.setAttribute('data-label', nombre);
      } else {
        celda.removeAttribute('data-label');
      }
      celda.classList.toggle('celda-principal', !suelta && columna === principal);
      celda.classList.toggle('celda-tilde', !nombre && !suelta && !!celda.querySelector('input[type=checkbox]'));
      columna += celda.colSpan;
    });
  }
}
