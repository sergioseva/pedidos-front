import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { of, throwError } from 'rxjs';

import { PendientesFacturarImpresoComponent } from './pendientes-facturar-impreso.component';
import { PrintRemitoService } from '../../../providers/print-remito.service';
import { ConfiguracionRemitoService } from '../../../providers/configuracion-remito.service';
import { ORIGEN_CONSIGNACION, ORIGEN_VENTA } from '../../../models/factura.model';

describe('PendientesFacturarImpresoComponent', () => {
  let fixture: ComponentFixture<PendientesFacturarImpresoComponent>;
  let component: PendientesFacturarImpresoComponent;
  let printService: any;
  let configuracionRemitoService: any;

  const filas = [
    { origen: ORIGEN_VENTA, itemId: 10, comercio: null, fechaVenta: new Date('2026-01-01'), libro: 'Libro Mostrador',
      isbn: '111', cantidad: 2, precio: 1000, margenPct: 40, montoAFacturar: 1200 },
    { origen: ORIGEN_CONSIGNACION, itemId: 20, comercio: 'Hotel Costa Azul', fechaVenta: new Date('2026-01-02'),
      libro: 'Libro Consignado', isbn: '222', cantidad: 1, precio: 1000, margenPct: 40, montoAFacturar: 600 }
  ];

  function crear() {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      declarations: [PendientesFacturarImpresoComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: PrintRemitoService, useValue: printService },
        { provide: ConfiguracionRemitoService, useValue: configuracionRemitoService }
      ]
    });
    fixture = TestBed.createComponent(PendientesFacturarImpresoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  beforeEach(waitForAsync(() => {
    printService = {
      cuentaPendientesFacturar: 'Luongo (SERGIO)',
      pendientesFacturarSeleccionados: filas,
      onDataReady: jasmine.createSpy('onDataReady')
    };
    configuracionRemitoService = {
      getConfiguracion: jasmine.createSpy('getConfiguracion').and.returnValue(of({ remitente: 'Libros Mario' }))
    };
    crear();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  /** No se recarga del backend por id: la seleccion es de la pantalla y viene stasheada aca. */
  it('should read the stashed cuenta label and rows, not fetch them', () => {
    expect(component.cuenta).toBe('Luongo (SERGIO)');
    expect(component.filas).toBe(filas);
  });

  it('should distinguish origen VENTA from CONSIGNACION', () => {
    expect(component.esConsignacion(filas[0])).toBeFalse();
    expect(component.esConsignacion(filas[1])).toBeTrue();
  });

  it('should total units and money', () => {
    expect(component.unidades).toBe(3);
    expect(component.total).toBe(1800);
  });

  it('should print once the remitente arrives', () => {
    expect(printService.onDataReady).toHaveBeenCalledTimes(1);
  });

  /** Si no hay nada seleccionado igual tiene que poder imprimir la hoja (vacia). */
  it('should still print with nothing selected', () => {
    printService.pendientesFacturarSeleccionados = [];

    crear();

    expect(component.filas.length).toBe(0);
    expect(component.total).toBe(0);
    expect(printService.onDataReady).toHaveBeenCalled();
  });

  /** Si algo falla, el papel sale igual: colgarse dejaria la pantalla tapada para siempre. */
  it('should print even when loading the remitente fails', () => {
    configuracionRemitoService.getConfiguracion.and.returnValue(throwError(() => ({ status: 500 })));

    crear();

    expect(printService.onDataReady).toHaveBeenCalled();
    expect(component.remitente).toBe('');
  });
});
