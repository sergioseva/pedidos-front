import { Injectable, Injector, inject } from '@angular/core';
import { ActivatedRouteSnapshot, BaseRouteReuseStrategy, CanDeactivateFn, Router } from '@angular/router';

/** Va en el `info` de los links del menu: distingue "toque el menu" de un cambio de filtros en la URL. */
export const DESDE_MENU = 'menu';

/** Pantalla con trabajo a medio hacer: decide si tocar su propio menu la empieza de nuevo. */
export interface ConfirmaReinicio {
  confirmarReinicio(): boolean | Promise<boolean>;
}

function vieneDelMenu(router: Router): boolean {
  return router.getCurrentNavigation()?.extras?.info === DESDE_MENU;
}

/**
 * Tocar en el menu la pantalla en la que ya se esta la abre de cero. Angular reusa el componente
 * cuando la ruta es la misma, asi que el clic no hacia nada: para salir del detalle de una cuenta
 * habia que ir a otra pantalla y volver.
 *
 * Los formularios (`data.formulario`) quedan como estaban: un clic de mas no puede tirar una venta
 * a medio cargar. Necesita `onSameUrlNavigation: 'reload'`; sin eso Angular descarta la navegacion
 * a la misma URL antes de llegar aca.
 */
@Injectable({ providedIn: 'root' })
export class MenuReuseStrategy extends BaseRouteReuseStrategy {

  /** El Router necesita esta clase para construirse: se lo pide recien al usarlo. */
  constructor(private injector: Injector) {
    super();
  }

  override shouldReuseRoute(future: ActivatedRouteSnapshot, curr: ActivatedRouteSnapshot): boolean {
    if (!super.shouldReuseRoute(future, curr)) {
      return false;
    }
    const esPantalla = !!future.routeConfig && future.outlet === 'primary';
    return !esPantalla || !!future.data['formulario'] || !vieneDelMenu(this.injector.get(Router));
  }
}

/** Solo pregunta al reiniciar la pantalla desde su propio menu; irse a otra sigue como siempre. */
export const confirmarReinicioGuard: CanDeactivateFn<ConfirmaReinicio> = (componente, _ruta, actual, proxima) => {
  const camino = (url: string) => url.split(/[?#]/)[0];
  const mismaPantalla = camino(actual.url) === camino(proxima.url);
  return !mismaPantalla || !vieneDelMenu(inject(Router)) || componente.confirmarReinicio();
};
