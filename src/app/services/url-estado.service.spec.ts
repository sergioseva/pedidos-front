import { Component } from '@angular/core';
import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { UrlEstadoService } from './url-estado.service';

@Component({ template: '', standalone: true })
class PantallaComponent { }

describe('UrlEstadoService', () => {
  let router: Router;
  let location: Location;
  let service: UrlEstadoService;
  /** Deja terminar las navegaciones, incluidas las que dispara el historial. */
  const espera = () => new Promise(r => setTimeout(r, 20));

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', component: PantallaComponent }])]
    });
    router = TestBed.inject(Router);
    location = TestBed.inject(Location);
    service = TestBed.inject(UrlEstadoService);
    router.setUpLocationChangeListener();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/ventas');
    await harness.navigateByUrl('/caja');
    service.escribir({ desde: '2026-12-10', hasta: '', detalle: null });
    await espera();
  });

  it('writes filters over the current history entry, without the empty ones', async () => {
    expect(router.url).toBe('/caja?desde=2026-12-10');
    location.back();
    await espera();
    expect(router.url).toBe('/ventas');
  });

  it('back closes an open detail and stays on the screen', async () => {
    service.abrirDetalle({ desde: '2026-12-10', detalle: 'VENTA-1' }, 'detalle');
    await espera();
    expect(router.url).toBe('/caja?desde=2026-12-10&detalle=VENTA-1');
    location.back();
    await espera();
    service.cerrarDetalle({ desde: '2026-12-10' }, 'detalle');
    await espera();
    expect(router.url).toBe('/caja?desde=2026-12-10');
  });

  it('closing the detail by hand leaves no extra history entry', async () => {
    service.abrirDetalle({ desde: '2026-12-10', detalle: 'VENTA-1' }, 'detalle');
    await espera();
    service.cerrarDetalle({ desde: '2026-12-10' }, 'detalle');
    await espera();
    expect(router.url).toBe('/caja?desde=2026-12-10');
    location.back();
    await espera();
    expect(router.url).toBe('/ventas');
  });

  it('a detail opened by a link is closed in place', async () => {
    await router.navigateByUrl('/caja?detalle=VENTA-1');
    service.abrirDetalle({ desde: '2026-12-10', detalle: 'VENTA-1' }, 'detalle');
    await espera();
    service.cerrarDetalle({ desde: '2026-12-10' }, 'detalle');
    await espera();
    expect(router.url).toBe('/caja?desde=2026-12-10');
  });

  /** El error real: con un detalle de Caja abierto, "Atras" le ponia las fechas de Caja a Ventas. */
  it('does not write its filters on the screen that replaced it', async () => {
    service.abrirDetalle({ detalle: 'VENTA-1' }, 'detalle');
    await espera();
    await router.navigateByUrl('/ventas');
    service.cerrarDetalle({ desde: '2026-12-10' }, 'detalle');
    await espera();
    expect(router.url).toBe('/ventas');
  });
});
