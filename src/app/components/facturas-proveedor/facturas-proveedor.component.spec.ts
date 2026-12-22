import { waitForAsync, ComponentFixture, TestBed, fakeAsync, flush } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { NgSelectModule } from '@ng-select/ng-select';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';

import { FacturasProveedorComponent } from './facturas-proveedor.component';
import { FacturaService } from '../../providers/factura.service';
import { CuentaProveedorService } from '../../providers/cuenta-proveedor.service';
import { DistribuidoraService } from '../../providers/distribuidora.service';

import { UrlEstadoService } from '../../services/url-estado.service';
const CUENTAS = [{ id: 1, descripcion: 'SBS' }];
const DISTRIBUIDORAS = [{ id: 5, descripcion: 'Luongo' }];
const FACTURAS = [{ id: 10, tipo: 'CONSIGNACION', cuentaProveedor: { distribuidora: { descripcion: 'SBS' } }, numero: 'F-1', monto: 2000, pagada: false }];

describe('FacturasProveedorComponent', () => {
  let component: FacturasProveedorComponent;
  let fixture: ComponentFixture<FacturasProveedorComponent>;
  let facturaService: any;
  let urlParams: any;
  let urlEstado: any;

  beforeEach(waitForAsync(() => {
    urlParams = {};
    urlEstado = { leer: () => urlParams, escribir: jasmine.createSpy('escribir') };
    facturaService = {
      buscar: jasmine.createSpy('buscar').and.returnValue(of(FACTURAS)),
      crearFactura: jasmine.createSpy('crearFactura').and.returnValue(of({})),
      crearNotaCredito: jasmine.createSpy('crearNotaCredito').and.returnValue(of({})),
      actualizarFactura: jasmine.createSpy('actualizarFactura').and.returnValue(of({})),
      marcarPagada: jasmine.createSpy('marcarPagada').and.returnValue(of({})),
      aplicarNotaCredito: jasmine.createSpy('aplicarNotaCredito').and.returnValue(of({})),
      quitarNotaCredito: jasmine.createSpy('quitarNotaCredito').and.returnValue(of({})),
      deleteFactura: jasmine.createSpy('deleteFactura').and.returnValue(of({}))
    };

    TestBed.configureTestingModule({
      declarations: [FacturasProveedorComponent],
      imports: [FormsModule, NgSelectModule],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: FacturaService, useValue: facturaService },
        { provide: CuentaProveedorService, useValue: {
            getCuentasProveedor: jasmine.createSpy('getCuentasProveedor').and.returnValue(of(CUENTAS))
          } },
        { provide: DistribuidoraService, useValue: {
            getDistribuidoras: jasmine.createSpy('getDistribuidoras').and.returnValue(of(DISTRIBUIDORAS))
          } },
        { provide: UrlEstadoService, useValue: urlEstado },
        DatePipe
      ]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FacturasProveedorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load the list on init', () => {
    expect(component).toBeTruthy();
    expect(facturaService.buscar).toHaveBeenCalledWith(null, null, null);
    expect(component.facturas).toEqual(FACTURAS as any);
  });

  describe('cargar', () => {
    it('passes the three filters through', () => {
      component.cuentaFiltro = CUENTAS[0] as any;
      component.distribuidoraFiltro = DISTRIBUIDORAS[0] as any;
      component.tipoFiltro = 'COMPRA';
      component.cargar();
      expect(facturaService.buscar).toHaveBeenCalledWith(1, 5, 'COMPRA');
    });
  });

  describe('puedeGuardar', () => {
    /** La cuenta de proveedor hace falta sea cual sea el tipo: ya no decide cual campo usar. */
    it('requires cuentaProveedorId regardless of tipo', () => {
      component.nueva = { tipo: 'CONSIGNACION', cuentaProveedorId: null, numero: 'N', fecha: '', vencimiento: '', monto: 100, notaCredito: false, aplicada: false };
      expect(component.puedeGuardar).toBeFalse();
      component.nueva.cuentaProveedorId = 1;
      expect(component.puedeGuardar).toBeTrue();

      component.nueva = { tipo: 'COMPRA', cuentaProveedorId: null, numero: 'N', fecha: '', vencimiento: '', monto: 100, notaCredito: false, aplicada: false };
      expect(component.puedeGuardar).toBeFalse();
      component.nueva.cuentaProveedorId = 1;
      expect(component.puedeGuardar).toBeTrue();
    });

    it('requires a tipo to be chosen at all', () => {
      component.nueva = { tipo: null, cuentaProveedorId: 1, numero: 'N', fecha: '', vencimiento: '', monto: 100, notaCredito: false, aplicada: false };
      expect(component.puedeGuardar).toBeFalse();
    });
  });

  describe('guardarFactura', () => {
    it('does nothing when the form is incomplete', () => {
      component.nueva = { tipo: null, cuentaProveedorId: null, numero: '', fecha: '', vencimiento: '', monto: null, notaCredito: false, aplicada: false };
      component.guardarFactura();
      expect(facturaService.crearFactura).not.toHaveBeenCalled();
    });

    /** La misma cuenta de proveedor sirve para una factura de compra en firme. */
    it('saves a factura de compra and reloads', () => {
      component.nueva = { tipo: 'COMPRA', cuentaProveedorId: 1, numero: 'FC-1', fecha: '2026-01-01', vencimiento: '', monto: 1000, notaCredito: false, aplicada: false };
      facturaService.buscar.calls.reset();

      component.guardarFactura();

      expect(facturaService.crearFactura).toHaveBeenCalledWith(component.nueva as any);
      expect(component.showNuevaFactura).toBeFalse();
      expect(facturaService.buscar).toHaveBeenCalled();
    });

    it('shows an error when the server rejects it', () => {
      facturaService.crearFactura.and.returnValue(throwError(() => ({ error: { message: 'Tipo invalido' } })));
      spyOn(Swal, 'fire');
      component.nueva = { tipo: 'COMPRA', cuentaProveedorId: 1, numero: 'FC-1', fecha: '', vencimiento: '', monto: 1000, notaCredito: false, aplicada: false };

      component.guardarFactura();

      expect(Swal.fire).toHaveBeenCalled();
      expect(component.guardando).toBeFalse();
    });

    /** El reclamo original: no se podia corregir el monto de una factura ya cargada. */
    it('updates instead of creating when editandoId is set', () => {
      component.editandoId = 10;
      component.nueva = { tipo: 'COMPRA', cuentaProveedorId: 1, numero: 'FC-1', fecha: '2026-01-01', vencimiento: '', monto: 1500, notaCredito: false, aplicada: false };
      facturaService.buscar.calls.reset();

      component.guardarFactura();

      expect(facturaService.actualizarFactura).toHaveBeenCalledWith(10, component.nueva);
      expect(facturaService.crearFactura).not.toHaveBeenCalled();
      expect(component.editandoId).toBeNull();
      expect(facturaService.buscar).toHaveBeenCalled();
    });

    /** El pedido mas reciente: se puede corregir si una factura es de consignacion o compra en firme. */
    it('includes the tipo when updating, so it can be corrected on edit', () => {
      component.editandoId = 10;
      component.nueva = { tipo: 'CONSIGNACION', cuentaProveedorId: 1, numero: 'F-1', fecha: '2026-01-01', vencimiento: '', monto: 500, notaCredito: false, aplicada: false };

      component.guardarFactura();

      expect(facturaService.actualizarFactura).toHaveBeenCalledWith(10, jasmine.objectContaining({ tipo: 'CONSIGNACION' }));
    });
  });

  describe('editarFactura', () => {
    it('opens the panel pre-filled from the factura, in edit mode', () => {
      const factura = {
        id: 7, tipo: 'COMPRA', cuentaProveedor: { id: 5, distribuidora: { descripcion: 'Luongo' } },
        numero: 'FC-9', fecha: new Date('2026-01-10'), vencimiento: new Date('2026-02-10'), monto: 800, notaCredito: false
      };

      component.editarFactura(factura as any);

      expect(component.editandoId).toBe(7);
      expect(component.showNuevaFactura).toBeTrue();
      expect(component.nueva.tipo).toBe('COMPRA');
      expect(component.nueva.cuentaProveedorId).toBe(5);
      expect(component.nueva.numero).toBe('FC-9');
      expect(component.nueva.monto).toBe(800);
    });

    /**
     * El reclamo original: el panel se abre arriba de la grilla, y si la factura editada esta
     * mas abajo en una lista larga, quedaba fuera de lo que se ve -- parecia que el lapiz no
     * hacia nada.
     */
    it('scrolls the panel into view once it renders', fakeAsync(() => {
      const factura = {
        id: 7, tipo: 'COMPRA', cuentaProveedor: { id: 5, distribuidora: { descripcion: 'Luongo' } },
        numero: 'FC-9', fecha: new Date('2026-01-10'), vencimiento: null, monto: 800, notaCredito: false
      };

      component.editarFactura(factura as any);
      fixture.detectChanges();
      const scrollSpy = spyOn(component.panelFactura.nativeElement, 'scrollIntoView');
      flush();

      expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    }));
  });

  describe('toggleNuevaFactura', () => {
    it('drops editandoId when the panel is closed or reopened for a new factura', () => {
      component.editandoId = 10;
      component.toggleNuevaFactura();
      expect(component.editandoId).toBeNull();
    });

    it('scrolls the panel into view when opening it for a new factura', fakeAsync(() => {
      component.toggleNuevaFactura();
      fixture.detectChanges();
      const scrollSpy = spyOn(component.panelFactura.nativeElement, 'scrollIntoView');
      flush();

      expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    }));
  });

  describe('marcarPagada', () => {
    /** El reclamo original: pagar una factura tiene que preguntar con que medio, para descontarlo de Caja. */
    it('asks for the fecha and then the medio de pago, and sends both', async () => {
      spyOn(Swal, 'fire').and.returnValues(
        Promise.resolve({ value: '2026-01-15' } as any),
        Promise.resolve({ value: 'TRANSFERENCIA_BBVA' } as any)
      );

      component.marcarPagada({ id: 10, tipo: 'CONSIGNACION' } as any);
      await Promise.resolve();
      await Promise.resolve();

      expect(Swal.fire).toHaveBeenCalledTimes(2);
      expect(facturaService.marcarPagada).toHaveBeenCalledWith(10, '2026-01-15', 'TRANSFERENCIA_BBVA');
    });

    it('warns about the gasto de mercaderia only for COMPRA', async () => {
      spyOn(Swal, 'fire').and.returnValues(
        Promise.resolve({ value: '2026-01-15' } as any),
        Promise.resolve({ value: 'EFECTIVO' } as any)
      );

      component.marcarPagada({ id: 10, tipo: 'COMPRA' } as any);
      await Promise.resolve();

      expect(Swal.fire).toHaveBeenCalledWith(jasmine.objectContaining({
        text: jasmine.stringContaining('Mercadería')
      }));
    });

    it('says that the notas de credito come off what is paid, and off the gasto', async () => {
      spyOn(Swal, 'fire').and.returnValues(
        Promise.resolve({ value: '2026-01-15' } as any),
        Promise.resolve({ value: 'EFECTIVO' } as any)
      );

      component.marcarPagada({ id: 10, tipo: 'COMPRA', monto: 1000, descuentoNotasCredito: 300 } as any);
      await Promise.resolve();

      const texto = (Swal.fire as jasmine.Spy).calls.first().args[0].text;
      expect(texto).toContain('700');
      expect(texto).toContain('notas de crédito');
      expect(texto).toContain('Mercadería');
    });

    it('does not mention the gasto for CONSIGNACION', async () => {
      spyOn(Swal, 'fire').and.returnValues(
        Promise.resolve({ value: '2026-01-15' } as any),
        Promise.resolve({ value: 'EFECTIVO' } as any)
      );

      component.marcarPagada({ id: 10, tipo: 'CONSIGNACION' } as any);
      await Promise.resolve();

      expect(Swal.fire).toHaveBeenCalledWith(jasmine.objectContaining({ text: undefined }));
    });

    /** Si las notas cubren toda la factura no sale plata: no tiene sentido preguntar el medio. */
    it('marks a factura fully covered by notas as saldada, asking only the fecha', async () => {
      spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ value: '2026-01-15' } as any));

      component.marcarPagada({ id: 10, tipo: 'COMPRA', monto: 500, descuentoNotasCredito: 500 } as any);
      await Promise.resolve();
      await Promise.resolve();

      expect(Swal.fire).toHaveBeenCalledTimes(1);
      expect((Swal.fire as jasmine.Spy).calls.first().args[0].text).toContain('no hay nada que pagar');
      expect(facturaService.marcarPagada).toHaveBeenCalledWith(10, '2026-01-15', null);
    });

    it('still asks for the medio when the notas leave something to pay', async () => {
      spyOn(Swal, 'fire').and.returnValues(
        Promise.resolve({ value: '2026-01-15' } as any),
        Promise.resolve({ value: 'EFECTIVO' } as any)
      );

      component.marcarPagada({ id: 10, tipo: 'COMPRA', monto: 500, descuentoNotasCredito: 499 } as any);
      await Promise.resolve();
      await Promise.resolve();

      expect(Swal.fire).toHaveBeenCalledTimes(2);
      expect(facturaService.marcarPagada).toHaveBeenCalledWith(10, '2026-01-15', 'EFECTIVO');
    });

    it('labels a factura paid without medio as saldada con notas', () => {
      expect(component.medioDeFactura({ pagada: true, medioPago: null } as any)).toBe('Saldada con notas de crédito');
      expect(component.medioDeFactura({ pagada: false } as any)).toBe('');
    });

    it('does nothing when the fecha prompt is cancelled', async () => {
      spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ value: undefined } as any));

      component.marcarPagada({ id: 10, tipo: 'CONSIGNACION' } as any);
      await Promise.resolve();

      expect(Swal.fire).toHaveBeenCalledTimes(1);
      expect(facturaService.marcarPagada).not.toHaveBeenCalled();
    });

    it('does nothing when the medio de pago prompt is cancelled', async () => {
      spyOn(Swal, 'fire').and.returnValues(
        Promise.resolve({ value: '2026-01-15' } as any),
        Promise.resolve({ value: undefined } as any)
      );

      component.marcarPagada({ id: 10, tipo: 'CONSIGNACION' } as any);
      await Promise.resolve();
      await Promise.resolve();

      expect(facturaService.marcarPagada).not.toHaveBeenCalled();
    });
  });

  describe('nuevaNotaCredito', () => {
    const factura = { id: 40, tipo: 'COMPRA', numero: 'FC-40', monto: 1000, descuentoNotasCredito: 200,
      cuentaProveedor: { id: 7 } } as any;

    it('opens the panel as a nota de credito of that cuenta and tipo, proposing what is left to pay', () => {
      component.nuevaNotaCredito(factura);

      expect(component.showNuevaFactura).toBeTrue();
      expect(component.notaParaFactura).toBe(factura);
      expect(component.nueva.tipo).toBe('COMPRA');
      expect(component.nueva.cuentaProveedorId).toBe(7);
      expect(component.nueva.notaCredito).toBeTrue();
      expect(component.nueva.monto).toBe(800);
      expect(component.restoConNota).toBe(0);
    });

    it('lets the monto be lowered, and says what is left to pay', () => {
      component.nuevaNotaCredito(factura);
      component.nueva.numero = 'NC-1';
      component.nueva.monto = 300;

      expect(component.restoConNota).toBe(500);
      expect(component.puedeGuardar).toBeTrue();
    });

    it('does not let the monto go over what is left to pay', () => {
      component.nuevaNotaCredito(factura);
      component.nueva.numero = 'NC-1';
      component.nueva.monto = 900;

      expect(component.puedeGuardar).toBeFalse();
    });

    it('saves through crearNotaCredito, not crearFactura, and closes the panel', () => {
      component.nuevaNotaCredito(factura);
      component.nueva.numero = 'NC-1';
      component.nueva.monto = 300;
      component.guardarFactura();

      expect(facturaService.crearNotaCredito).toHaveBeenCalledWith(40,
        { numero: 'NC-1', fecha: component.nueva.fecha, monto: 300 });
      expect(facturaService.crearFactura).not.toHaveBeenCalled();
      expect(component.showNuevaFactura).toBeFalse();
      expect(component.notaParaFactura).toBeNull();
    });

    it('a plain Nueva Factura afterwards is not a nota for that factura anymore', () => {
      component.nuevaNotaCredito(factura);
      component.toggleNuevaFactura();
      component.toggleNuevaFactura();

      expect(component.notaParaFactura).toBeNull();
      expect(component.nueva.notaCredito).toBeFalse();
    });
  });

  describe('borrarFactura', () => {
    it('deletes after confirmation and reloads', async () => {
      spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ value: true } as any));
      facturaService.buscar.calls.reset();

      component.borrarFactura(FACTURAS[0] as any);
      await Promise.resolve();

      expect(facturaService.deleteFactura).toHaveBeenCalledWith(10);
      expect(facturaService.buscar).toHaveBeenCalled();
    });
  });

  describe('deudaTotal', () => {
    /** El reclamo original: ver de un vistazo cuanto se debe de lo que esta filtrado. */
    it('sums the pending (unpaid, non-credito) facturas', () => {
      component.facturas = [
        { monto: 1000, pagada: false, notaCredito: false },
        { monto: 500, pagada: false, notaCredito: false },
        { monto: 2000, pagada: true, notaCredito: false }
      ] as any;
      expect(component.deudaTotal).toBe(1500);
    });

    it('subtracts notas de credito regardless of pagada', () => {
      component.facturas = [
        { monto: 1000, pagada: false, notaCredito: false },
        { monto: 300, pagada: false, notaCredito: true }
      ] as any;
      expect(component.deudaTotal).toBe(700);
    });

    it('counts a factura net of its notas, and does not subtract applied notas again', () => {
      component.facturas = [
        { id: 1, monto: 1000, pagada: false, notaCredito: false, descuentoNotasCredito: 300 },
        { id: 2, monto: 300, notaCredito: true, aplicadaAFacturaId: 1 },
        { id: 3, monto: 200, notaCredito: true, aplicadaAFacturaId: 99 }
      ] as any;
      expect(component.deudaTotal).toBe(700);
    });

    it('can go negative when credit notes exceed what is pending', () => {
      component.facturas = [
        { monto: 100, pagada: false, notaCredito: false },
        { monto: 500, pagada: false, notaCredito: true }
      ] as any;
      expect(component.deudaTotal).toBe(-400);
    });

    it('is zero with no facturas loaded', () => {
      component.facturas = [];
      expect(component.deudaTotal).toBe(0);
    });
  });

  describe('nota de credito', () => {
    it('saves the notaCredito flag along with the rest of the form', () => {
      component.nueva = {
        tipo: 'COMPRA', cuentaProveedorId: 1, numero: 'NC-1',
        fecha: '2026-01-01', vencimiento: '', monto: 300, notaCredito: true, aplicada: false
      };

      component.guardarFactura();

      expect(facturaService.crearFactura).toHaveBeenCalledWith(component.nueva as any);
    });
  });

  describe('aplicarNotaCredito', () => {
    const NOTA = { id: 20, notaCredito: true, monto: 300, cuentaProveedor: { id: 1 } } as any;
    const DE_LA_CUENTA = [
      { id: 30, numero: 'FC-1', monto: 1000, descuentoNotasCredito: 0, pagada: true, fechaPago: new Date(2026, 10, 30), medioPago: 'EFECTIVO' },
      { id: 31, numero: 'FC-2', monto: 200, descuentoNotasCredito: 0, pagada: false },
      { id: 32, numero: 'FC-3', monto: 500, descuentoNotasCredito: 300, pagada: false },
      { id: 20, numero: 'NC-1', monto: 300, notaCredito: true }
    ];

    /** El reclamo: la nota se desconto de un pago en efectivo, y Caja tiene que restar menos. */
    it('offers the facturas of the same cuenta that can take it, paid ones included, and applies it', async () => {
      facturaService.buscar.and.returnValue(of(DE_LA_CUENTA));
      spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ value: '30' } as any));
      facturaService.buscar.calls.reset();

      component.aplicarNotaCredito(NOTA);
      await Promise.resolve();

      expect(facturaService.buscar).toHaveBeenCalledWith(1);
      const opciones = (Swal.fire as jasmine.Spy).calls.mostRecent().args[0].inputOptions;
      // FC-2 es menor que la nota y FC-3 ya tiene descontado casi todo; la nota misma no se ofrece.
      expect(Object.keys(opciones)).toEqual(['30']);
      expect(opciones['30']).toContain('FC-1');
      expect(opciones['30']).toContain('pagada');
      expect(facturaService.aplicarNotaCredito).toHaveBeenCalledWith(20, 30);
    });

    it('applies nothing when the choice is cancelled', async () => {
      facturaService.buscar.and.returnValue(of(DE_LA_CUENTA));
      spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ value: undefined } as any));

      component.aplicarNotaCredito(NOTA);
      await Promise.resolve();

      expect(facturaService.aplicarNotaCredito).not.toHaveBeenCalled();
    });

    it('says so when no factura of the cuenta can take it', () => {
      facturaService.buscar.and.returnValue(of([DE_LA_CUENTA[1]]));
      spyOn(Swal, 'fire').and.returnValue(Promise.resolve({} as any));

      component.aplicarNotaCredito(NOTA);

      expect(Swal.fire).toHaveBeenCalledWith(jasmine.objectContaining({ icon: 'info' }));
      expect(facturaService.aplicarNotaCredito).not.toHaveBeenCalled();
    });

    it('quitarNotaCredito removes it after confirmation and reloads', async () => {
      spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ value: true } as any));
      facturaService.buscar.calls.reset();

      component.quitarNotaCredito({ id: 20, aplicadaAFacturaNumero: 'FC-1', aplicadaAFacturaPagada: true } as any);
      await Promise.resolve();

      expect(facturaService.quitarNotaCredito).toHaveBeenCalledWith(20);
      expect(facturaService.buscar).toHaveBeenCalled();
    });
  });

  describe('destinatario', () => {
    it('shows the cuenta de proveedor distribuidora and titular when present', () => {
      const factura = { cuentaProveedor: { distribuidora: { descripcion: 'SBS' }, titular: 'SERGIO' } };
      expect(component.destinatario(factura as any)).toBe('SBS (SERGIO)');
    });

    /** Compra en firme usa la misma cuenta de proveedor, sin titular distingue solo la distribuidora. */
    it('shows the distribuidora alone for a COMPRA factura with no titular', () => {
      const factura = { cuentaProveedor: { distribuidora: { descripcion: 'Luongo' }, titular: null } };
      expect(component.destinatario(factura as any)).toBe('Luongo');
    });

    it('is blank when there is no cuentaProveedor at all', () => {
      const factura = { cuentaProveedor: null };
      expect(component.destinatario(factura as any)).toBe('');
    });
  });

  describe('formatPrecio', () => {
    /** El reclamo original: la pantalla redondeaba y escondia los centavos. */
    it('always shows two decimals, never rounds them away', () => {
      expect(component.formatPrecio(1234.5)).toBe('$ 1.234,50');
      expect(component.formatPrecio(1000)).toBe('$ 1.000,00');
    });
  });
  describe('link compartible', () => {
    const crear = () => {
      fixture = TestBed.createComponent(FacturasProveedorComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
    };

    it('guarda los filtros en la URL', () => {
      component.tipoFiltro = 'COMPRA';
      component.cuentaFiltro = { id: 1 } as any;
      component.distribuidoraFiltro = { id: 5 } as any;
      component.cargar();
      expect(urlEstado.escribir.calls.mostRecent().args[0]).toEqual(
        { tipo: 'COMPRA', cuenta: 1, distribuidora: 5, factura: null });
    });

    it('abre con los filtros del link y los elige cuando llegan las listas', () => {
      facturaService.buscar.calls.reset();
      urlParams = { tipo: 'COMPRA', cuenta: '1', distribuidora: '5', factura: '10' };
      crear();
      expect(facturaService.buscar).toHaveBeenCalledWith(1, 5, 'COMPRA');
      expect(component.cuentaFiltro.id).toBe(1);
      expect(component.distribuidoraFiltro.id).toBe(5);
      expect(component.facturaResaltada).toBe(10);
    });

    it('ignora un tipo que no existe', () => {
      urlParams = { tipo: 'CUALQUIERA' };
      crear();
      expect(component.tipoFiltro).toBeNull();
    });

    it('copiar el link de una factura la senala', () => {
      spyOn(navigator.clipboard, 'writeText').and.returnValue(Promise.resolve());
      component.copiarLinkDe(FACTURAS[0] as any);
      expect(component.facturaResaltada).toBe(10);
      expect((navigator.clipboard.writeText as jasmine.Spy).calls.mostRecent().args[0]).toContain('factura=10');
    });
  });
});
