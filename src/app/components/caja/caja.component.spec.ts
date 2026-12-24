import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';
import { fakeAsync, tick } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { BsModalService } from 'ngx-bootstrap/modal';
import { of, throwError } from 'rxjs';

import { CajaComponent } from './caja.component';
import { CajaService } from '../../providers/caja.service';
import { VentasService } from '../../providers/ventas.service';
import { RemitosService } from '../../providers/remitos.service';
import { FacturaService } from '../../providers/factura.service';
import { MovimientoSocioService } from '../../providers/movimiento-socio.service';
import { UrlEstadoService } from '../../services/url-estado.service';
import { ORIGEN_VENTA, ORIGEN_CONSIGNACION, ORIGEN_SOCIO, ORIGEN_MANUAL, ORIGEN_FACTURA, ORIGEN_GASTO } from '../../models/caja.model';
import { mockBsModalService } from '../../testing/test-helpers';

const RESUMEN = [{ medioPago: 'EFECTIVO', ventas: 1000, consignacion: 0, socios: 0, manual: 0, facturas: 0, gastos: 0, total: 1000 }];
const MOVIMIENTOS = [{ id: 7, fecha: '2026-01-01', medioPago: 'EFECTIVO', tipo: 'INGRESO', monto: 500, detalle: 'Ajuste caja' }];
const DETALLE = [
  { origen: ORIGEN_VENTA, fecha: '2026-01-01', medioPago: 'EFECTIVO', descripcion: 'Venta #1', monto: 1000, origenId: 1 },
  { origen: ORIGEN_CONSIGNACION, fecha: '2026-01-01', medioPago: 'EFECTIVO',
    descripcion: 'Cobro consignacion - X', monto: 500, origenId: 2 },
  { origen: ORIGEN_FACTURA, fecha: '2026-01-01', medioPago: 'EFECTIVO', descripcion: 'Pago factura F-1', monto: -300, origenId: 3 },
  { origen: ORIGEN_SOCIO, fecha: '2026-01-01', medioPago: 'EFECTIVO', descripcion: 'Retiro - SERGIO', monto: -200, origenId: 4 },
  { origen: ORIGEN_MANUAL, fecha: '2026-01-01', medioPago: 'EFECTIVO', descripcion: 'Ajuste caja', monto: 500, origenId: 7 },
  { origen: ORIGEN_GASTO, fecha: '2026-01-01', medioPago: 'TRANSFERENCIA_BBVA', descripcion: 'Gasto alquiler', monto: -400, origenId: 8 },
  { origen: ORIGEN_GASTO, fecha: '2026-01-01', medioPago: null, descripcion: 'Gasto luz', monto: -150, origenId: 9 }
];

const SALDOS = {
  cierreBase: '2025-11',
  saldoInicialFecha: null,
  desde: '2025-12-01',
  cuentas: [
    { cuenta: 'EFECTIVO', saldoInicial: 1000, movimientos: 500, saldoFinal: 1500 },
    { cuenta: 'BANCO', saldoInicial: 2000, movimientos: -300, saldoFinal: 1700 },
    { cuenta: 'MERCADOPAGO', saldoInicial: 0, movimientos: 0, saldoFinal: 0 }
  ],
  sinCuenta: 0
};

describe('CajaComponent', () => {
  let component: CajaComponent;
  let fixture: ComponentFixture<CajaComponent>;
  let cajaService: any;
  let ventasService: any;
  let remitosService: any;
  let facturaService: any;
  let movimientoSocioService: any;
  let modalService: any;
  let urlParams: any;
  let urlEstado: any;

  beforeEach(waitForAsync(() => {
    urlParams = {};
    urlEstado = { leer: () => urlParams, escribir: jasmine.createSpy('escribir'),
                  abrirDetalle: jasmine.createSpy('abrirDetalle'), cerrarDetalle: jasmine.createSpy('cerrarDetalle') };
    cajaService = {
      resumen: jasmine.createSpy('resumen').and.returnValue(of(RESUMEN)),
      saldos: jasmine.createSpy('saldos').and.returnValue(of(SALDOS)),
      detalle: jasmine.createSpy('detalle').and.returnValue(of(DETALLE)),
      buscar: jasmine.createSpy('buscar').and.returnValue(of(MOVIMIENTOS)),
      insertMovimiento: jasmine.createSpy('insertMovimiento').and.returnValue(of({})),
      deleteMovimiento: jasmine.createSpy('deleteMovimiento').and.returnValue(of({}))
    };
    ventasService = {
      getVenta: jasmine.createSpy('getVenta').and.returnValue(
        of({ id: 1, items: [{ libro: 'Libro', cantidad: 1, precio: 1000 }], total: 1000 }))
    };
    remitosService = {
      getRemito: jasmine.createSpy('getRemito').and.returnValue(
        of({ re_remito_k: 2, re_comercio_cm: { descripcion: 'X' }, items: [] }))
    };
    facturaService = {
      getFactura: jasmine.createSpy('getFactura').and.returnValue(of({ id: 3, numero: 'F-1', monto: 300 }))
    };
    movimientoSocioService = {
      getById: jasmine.createSpy('getById').and.returnValue(
        of({ id: 4, socio: 'SERGIO', tipo: 'RETIRO', monto: -200, contraparte: 'Gabriel' }))
    };
    modalService = mockBsModalService();

    TestBed.configureTestingModule({
      declarations: [CajaComponent],
      imports: [FormsModule],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: CajaService, useValue: cajaService },
        { provide: VentasService, useValue: ventasService },
        { provide: RemitosService, useValue: remitosService },
        { provide: FacturaService, useValue: facturaService },
        { provide: MovimientoSocioService, useValue: movimientoSocioService },
        { provide: BsModalService, useValue: modalService },
        { provide: UrlEstadoService, useValue: urlEstado },
        DatePipe
      ]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CajaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('muestra el saldo de cada cuenta y de que cierre parte', () => {
    expect(cajaService.saldos).toHaveBeenCalledWith(component.fromDate, component.toDate);
    const texto = fixture.nativeElement.textContent;
    expect(texto).toContain('Saldo por cuenta');
    expect(texto).toContain('Banco Francés (incluye tarjetas)');
    expect(texto).toContain('cierre de caja de noviembre 2025');
    expect(texto).toContain('Al empezar el 01/12/2025');
  });

  it('sin cierre anterior avisa que no hay saldo y muestra solo los movimientos', () => {
    cajaService.saldos.and.returnValue(of({
      cierreBase: null, saldoInicialFecha: null, desde: '2025-12-01', sinCuenta: 0,
      cuentas: [{ cuenta: 'EFECTIVO', saldoInicial: null, movimientos: 500, saldoFinal: null }]
    }));
    component.cargar();
    fixture.detectChanges();
    const texto = fixture.nativeElement.textContent;
    expect(texto).toContain('No hay un punto de partida');
    expect(texto).toContain('—');
  });

  it('should create and load resumen, detalle and movimientos on init', () => {
    expect(component).toBeTruthy();
    expect(component.resumen).toEqual(RESUMEN as any);
    expect(component.detalle).toEqual(DETALLE as any);
    expect(component.movimientos).toEqual(MOVIMIENTOS as any);
  });

  describe('verDetalle', () => {
    const template: any = {};

    it('opens the modal for the row that was clicked', () => {
      component.verDetalle(DETALLE[0] as any, template);

      expect(modalService.show).toHaveBeenCalledWith(template, { class: 'modal-lg' });
      expect(component.detalleAbierto).toBe(DETALLE[0] as any);
    });

    it('fetches the venta by its origenId for ORIGEN_VENTA', () => {
      component.verDetalle(DETALLE[0] as any, template);

      expect(ventasService.getVenta).toHaveBeenCalledWith(1);
      expect(component.ventaDetalle.id).toBe(1);
      expect(component.cargandoDetalle).toBeFalse();
    });

    it('fetches the remito de venta by its origenId for ORIGEN_CONSIGNACION', () => {
      component.verDetalle(DETALLE[1] as any, template);

      expect(remitosService.getRemito).toHaveBeenCalledWith(2);
      expect(component.remitoDetalle.re_remito_k).toBe(2);
    });

    it('fetches the factura by its origenId for ORIGEN_FACTURA', () => {
      component.verDetalle(DETALLE[2] as any, template);

      expect(facturaService.getFactura).toHaveBeenCalledWith(3);
      expect(component.facturaDetalle.numero).toBe('F-1');
    });

    it('fetches the movimiento socio by its origenId for ORIGEN_SOCIO (contraparte, not in the resumen row)', () => {
      component.verDetalle(DETALLE[3] as any, template);

      expect(movimientoSocioService.getById).toHaveBeenCalledWith(4);
      expect(component.movimientoSocioDetalle.contraparte).toBe('Gabriel');
    });

    /** El reclamo real: MANUAL ya esta cargado en `movimientos`, no hace falta pedirlo de nuevo. */
    it('reads the manual movement from the already-loaded movimientos, with no extra request', () => {
      component.verDetalle(DETALLE[4] as any, template);

      expect(component.movimientoManualDetalle).toEqual(MOVIMIENTOS[0] as any);
      expect(component.cargandoDetalle).toBeFalse();
    });

    it('clears the previous detalle before loading the new one', () => {
      component.verDetalle(DETALLE[0] as any, template);
      expect(component.ventaDetalle).toBeTruthy();

      component.verDetalle(DETALLE[2] as any, template);

      expect(component.ventaDetalle).toBeNull();
      expect(component.facturaDetalle).toBeTruthy();
    });

    it('surfaces an error and stops loading when the fetch fails', () => {
      ventasService.getVenta.and.returnValue(throwError(() => ({ error: { message: 'no' } })));

      component.verDetalle(DETALLE[0] as any, template);

      expect(component.cargandoDetalle).toBeFalse();
      expect(component.ventaDetalle).toBeNull();
    });
  });

  describe('cerrarDetalle', () => {
    it('hides the modal', () => {
      component.verDetalle(DETALLE[0] as any, {} as any);
      const hideSpy = component.modalRef.hide as jasmine.Spy;

      component.cerrarDetalle();

      expect(hideSpy).toHaveBeenCalled();
    });

    it('does nothing when no modal is open', () => {
      expect(() => component.cerrarDetalle()).not.toThrow();
    });
  });

  describe('gastos', () => {
    it('opens a GASTO row without any extra request', () => {
      component.verDetalle(DETALLE[5] as any, {} as any);

      expect(component.cargandoDetalle).toBe(false);
      expect(component.detalleAbierto).toBe(DETALLE[5] as any);
    });

    /** Los viejos, sin medio, no restan de ninguna cuenta: la pantalla tiene que avisarlo. */
    it('counts only the gastos with no medio as sin medio', () => {
      expect(component.gastosSinMedio.map(d => d.origenId)).toEqual([9]);
      expect(component.totalGastosSinMedio).toBe(-150);
    });

    it('labels a missing medio as Sin medio', () => {
      expect(component.etiquetaDeMedio(null)).toBe('Sin medio');
      expect(component.etiquetaDeMedio('EFECTIVO')).toBe('Efectivo');
    });
  });
  describe('link compartible', () => {
    const crear = () => {
      fixture = TestBed.createComponent(CajaComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
    };

    it('guarda el rango en la URL', () => {
      component.dateFilter(7);
      const escrito = urlEstado.escribir.calls.mostRecent().args[0];
      expect(escrito.desde).toBe(component.fromDate);
      expect(escrito.hasta).toBe(component.toDate);
      expect(escrito.rango).toBe('7');
      expect(escrito.detalle).toBeNull();
    });

    it('abre con el rango del link', () => {
      cajaService.resumen.calls.reset();
      urlParams = { desde: '2026-12-01', hasta: '2026-12-15' };
      crear();
      expect(cajaService.resumen).toHaveBeenCalledWith('2026-12-01', '2026-12-15');
      expect(component.filtroActivo).toBeNull();
    });

    it('abre el detalle que pide el link', fakeAsync(() => {
      urlParams = { desde: '2026-01-01', hasta: '2026-01-01', detalle: 'VENTA-1' };
      crear();
      tick();
      expect(component.detalleAbierto.origenId).toBe(1);
      expect(ventasService.getVenta).toHaveBeenCalledWith(1);
    }));

    it('al ver un detalle lo pone en el link', () => {
      component.verDetalle(DETALLE[2] as any, null);
      expect(urlEstado.abrirDetalle.calls.mostRecent().args[0].detalle).toBe(ORIGEN_FACTURA + '-3');
    });
  });
});
