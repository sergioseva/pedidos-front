import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, RouteReuseStrategy, Router, withRouterConfig } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ROUTES } from '../app.routes';
import { GRUPOS_MENU } from '../components/shared/navbar/navbar.component';
import { confirmarReinicioGuard, DESDE_MENU, MenuReuseStrategy } from './menu-reuse.strategy';

@Component({ template: '', standalone: true })
class PantallaComponent {
  static respuesta = true;
  static preguntas = 0;
  confirmarReinicio() {
    PantallaComponent.preguntas++;
    return PantallaComponent.respuesta;
  }
}

describe('MenuReuseStrategy', () => {
  let harness: RouterTestingHarness;
  let router: Router;

  const pantalla = () => harness.routeDebugElement.componentInstance;
  const tocarMenu = (url: string) => router.navigateByUrl(url, { info: DESDE_MENU });

  beforeEach(async () => {
    PantallaComponent.respuesta = true;
    PantallaComponent.preguntas = 0;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'lista', component: PantallaComponent },
          { path: 'otra', component: PantallaComponent },
          { path: 'venta', component: PantallaComponent, data: { formulario: true } },
          { path: 'marcas', component: PantallaComponent, canDeactivate: [confirmarReinicioGuard],
            runGuardsAndResolvers: 'always' }
        ], withRouterConfig({ onSameUrlNavigation: 'reload' })),
        { provide: RouteReuseStrategy, useExisting: MenuReuseStrategy }
      ]
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
  });

  /** El reclamo real: estando en el detalle, tocar el menu dejaba la misma pantalla. */
  it('starts the screen over when its own menu item is clicked, same URL or with params', async () => {
    await harness.navigateByUrl('/lista');
    const primera = pantalla();
    await tocarMenu('/lista');
    const segunda = pantalla();
    expect(segunda).not.toBe(primera);

    await router.navigateByUrl('/lista?cuenta=15');
    expect(pantalla()).toBe(segunda);
    await tocarMenu('/lista');
    expect(pantalla()).not.toBe(segunda);
    expect(router.url).toBe('/lista');
  });

  it('keeps the screen when only its filters change in the URL', async () => {
    await harness.navigateByUrl('/lista');
    const primera = pantalla();
    await router.navigateByUrl('/lista?q=borges', { replaceUrl: true });
    await router.navigateByUrl('/lista?q=borges', { replaceUrl: true });
    expect(pantalla()).toBe(primera);
  });

  it('never throws away a form in progress', async () => {
    await harness.navigateByUrl('/venta');
    const primera = pantalla();
    await tocarMenu('/venta');
    expect(pantalla()).toBe(primera);
  });

  it('asks a screen with work in progress, and stays as it was if the answer is no', async () => {
    await harness.navigateByUrl('/marcas?negocio=3');
    const primera = pantalla();
    PantallaComponent.respuesta = false;
    await tocarMenu('/marcas');
    expect(pantalla()).toBe(primera);
    expect(router.url).toBe('/marcas?negocio=3');

    PantallaComponent.respuesta = true;
    await tocarMenu('/marcas');
    expect(pantalla()).not.toBe(primera);
  });

  it('does not ask when changing filters or going to another screen', async () => {
    await harness.navigateByUrl('/marcas');
    await router.navigateByUrl('/marcas?negocio=3');
    await tocarMenu('/otra');
    expect(PantallaComponent.preguntas).toBe(0);
  });

  it('marks as formulario every menu screen where something is being loaded', () => {
    const formularios = GRUPOS_MENU.reduce((rutas, g) => rutas.concat(g.items.map(i => i.ruta)), [] as string[])
      .filter(ruta => ROUTES.find(r => r.path === ruta)?.data?.['formulario']);
    expect(formularios.sort()).toEqual(['cierre-caja', 'configuracion', 'configuracion-remito', 'importarcatalogo',
      'pedidosdistribuidora', 'remito', 'remito-consignacion', 'venta']);
  });
});
