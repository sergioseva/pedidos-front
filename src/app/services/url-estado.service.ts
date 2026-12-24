import { Location } from '@angular/common';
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

  /** El detalle abierto agrego una entrada al historial: al cerrarlo hay que sacarla. */
  private apilado = false;

  constructor(private router: Router, private location: Location) {}

  /** Los parametros de la URL actual. */
  leer(): Params {
    return this.router.parseUrl(this.router.url).queryParams;
  }

  /** Reemplaza los parametros de la URL actual. Vacios, null y false no se escriben. */
  escribir(params: Params): void {
    this.navegar(params, true);
  }

  /**
   * Se abrio un detalle en un dialogo (`clave` es su parametro). Este si agrega una entrada al
   * historial: "Atras" cierra el detalle en vez de irse de la pantalla. Si ya estaba en la URL lo
   * abrio un link, y no hay nada que agregar.
   */
  abrirDetalle(params: Params, clave: string): void {
    this.apilado = String(this.leer()[clave] ?? '') !== String(params[clave]);
    this.navegar(params, !this.apilado);
  }

  /**
   * Se cerro el detalle, como sea. Si el parametro ya no esta, lo cerro "Atras" (o se fue a otra
   * pantalla) y la URL ya es la que corresponde: escribirla le pondria estos filtros a la otra.
   */
  cerrarDetalle(params: Params, clave: string): void {
    const apilado = this.apilado;
    this.apilado = false;
    if (!(clave in this.leer()) || this.router.getCurrentNavigation()) {
      return;
    }
    if (apilado) {
      this.location.back();
    } else {
      this.escribir(params);
    }
  }

  private navegar(params: Params, replaceUrl: boolean): void {
    const arbol = this.router.parseUrl(this.router.url);
    const limpios: Params = {};
    Object.keys(params).forEach(k => {
      const v = params[k];
      if (v !== null && v !== undefined && v !== '' && v !== false) {
        limpios[k] = v;
      }
    });
    arbol.queryParams = limpios;
    this.router.navigateByUrl(arbol, { replaceUrl });
  }
}
