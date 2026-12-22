import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { DatePipe, registerLocaleData } from '@angular/common';
import localeAr from '@angular/common/locales/es-AR';
import { of } from 'rxjs';

import { GastosComponent } from './gastos.component';
import { GastoService } from '../../providers/gasto.service';
import { UrlEstadoService } from '../../services/url-estado.service';

registerLocaleData(localeAr);

describe('GastosComponent', () => {
  let component: GastosComponent;
  let fixture: ComponentFixture<GastosComponent>;
  let gastoService: any;
  let urlParams: any;
  let urlEstado: any;

  beforeEach(waitForAsync(() => {
    urlParams = {};
    urlEstado = { leer: () => urlParams, escribir: jasmine.createSpy('escribir') };
    gastoService = { buscar: jasmine.createSpy('buscar').and.returnValue(of([])) };

    TestBed.configureTestingModule({
      declarations: [GastosComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: GastoService, useValue: gastoService },
        { provide: UrlEstadoService, useValue: urlEstado },
        DatePipe
      ]
    }).compileComponents();
  }));

  const crear = () => {
    fixture = TestBed.createComponent(GastosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  const mesDe = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');

  it('sin link abre en el mes actual y lo pone en la URL', () => {
    crear();
    expect(urlEstado.escribir).toHaveBeenCalledWith({ mes: mesDe(new Date()) });
  });

  it('guarda en la URL el mes al que se cambia', () => {
    crear();
    component.cambiarMes(-1);
    const hoy = new Date();
    expect(urlEstado.escribir.calls.mostRecent().args[0]).toEqual(
      { mes: mesDe(new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1)) });
  });

  it('abre en el mes del link y pide ese mes', () => {
    urlParams = { mes: '2026-03' };
    crear();
    expect(component.mesActual.getFullYear()).toBe(2026);
    expect(component.mesActual.getMonth()).toBe(2);
    expect(gastoService.buscar).toHaveBeenCalledWith('2026-03-01', '2026-03-31');
  });

  it('ignora un mes invalido', () => {
    urlParams = { mes: '2026-13' };
    crear();
    expect(component.mesActual.getMonth()).toBe(new Date().getMonth());
  });
});
