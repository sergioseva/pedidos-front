import { Injectable } from '@angular/core';
import { Params, Router } from '@angular/router';

/**
 * Lo que una pantalla esta mostrando (filtros, la fila abierta) guardado en la URL, para que el
 * link se pueda copiar y mandar: quien lo abre ve lo mismo.
 *
 * Se escribe con replaceUrl: cada cambio de filtro reemplaza la entrada del historial en vez de
 * agregar una, si no "Atras" recorreria filtro por filtro en vez de volver a la pantalla anterior.
 * La ruta es la misma, asi que Angular reusa el componente: escribir no lo reinicia.
 */
@Injectable({ providedIn: 'root' })
export class UrlEstadoService {

  constructor(private router: Router) {}

  /** Los parametros de la URL actual. */
  leer(): Params {
    return this.router.parseUrl(this.router.url).queryParams;
  }

  /** Reemplaza los parametros de la URL actual. Vacios, null y false no se escriben. */
  escribir(params: Params): void {
    const arbol = this.router.parseUrl(this.router.url);
    const limpios: Params = {};
    Object.keys(params).forEach(k => {
      const v = params[k];
      if (v !== null && v !== undefined && v !== '' && v !== false) {
        limpios[k] = v;
      }
    });
    arbol.queryParams = limpios;
    this.router.navigateByUrl(arbol, { replaceUrl: true });
  }
}
