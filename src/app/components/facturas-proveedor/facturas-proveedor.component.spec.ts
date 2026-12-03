import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';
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

const CUENTAS = [{ id: 1, descripcion: 'SBS' }];
const DISTRIBUIDORAS = [{ id: 5, descripcion: 'Luongo' }];
const FACTURAS = [{ id: 10, tipo: 'CONSIGNACION', cuentaProveedor: { distribuidora: { descripcion: 'SBS' } }, numero: 'F-1', monto: 2000, pagada: false }];

describe('FacturasProveedorComponent', () => {
  let component: FacturasProveedorComponent;
  let fixture: ComponentFixture<FacturasProveedorComponent>;
  let facturaService: any;

  beforeEach(waitForAsync(() => {
    facturaService = {
      buscar: jasmine.createSpy('buscar').and.returnValue(of(FACTURAS)),
      crearFactura: jasmine.createSpy('crearFactura').and.returnValue(of({})),
      actualizarFactura: jasmine.createSpy('actualizarFactura').and.returnValue(of({})),
      marcarPagada: jasmine.createSpy('marcarPagada').and.returnValue(of({})),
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

  describe('tipo seleccionado', () => {
    it('shows the cuenta de proveedor field only for CONSIGNACION', () => {
      component.nueva.tipo = 'CONSIGNACION';
      expect(component.esConsignacion).toBeTrue();
      expect(component.esCompra).toBeFalse();
    });

    it('shows the distribuidora field only for COMPRA', () => {
      component.nueva.tipo = 'COMPRA';
      expect(component.esCompra).toBeTrue();
      expect(component.esConsignacion).toBeFalse();
    });

    it('drops the stale secondary id when the tipo changes', () => {
      component.nueva.cuentaProveedorId = 1;
      component.nueva.distribuidoraId = 5;
      component.onTipoChange();
      expect(component.nueva.cuentaProveedorId).toBeNull();
      expect(component.nueva.distribuidoraId).toBeNull();
    });
  });

  describe('puedeGuardar', () => {
    it('requires cuentaProveedorId for CONSIGNACION, not distribuidoraId', () => {
      component.nueva = { tipo: 'CONSIGNACION', cuentaProveedorId: null, distribuidoraId: 5, numero: 'N', fecha: '', vencimiento: '', monto: 100, notaCredito: false };
      expect(component.puedeGuardar).toBeFalse();
      component.nueva.cuentaProveedorId = 1;
      expect(component.puedeGuardar).toBeTrue();
    });

    it('requires distribuidoraId for COMPRA, not cuentaProveedorId', () => {
      component.nueva = { tipo: 'COMPRA', cuentaProveedorId: 1, distribuidoraId: null, numero: 'N', fecha: '', vencimiento: '', monto: 100, notaCredito: false };
      expect(component.puedeGuardar).toBeFalse();
      component.nueva.distribuidoraId = 5;
      expect(component.puedeGuardar).toBeTrue();
    });

    it('requires a tipo to be chosen at all', () => {
      component.nueva = { tipo: null, cuentaProveedorId: 1, distribuidoraId: null, numero: 'N', fecha: '', vencimiento: '', monto: 100, notaCredito: false };
      expect(component.puedeGuardar).toBeFalse();
    });
  });

  describe('guardarFactura', () => {
    it('does nothing when the form is incomplete', () => {
      component.nueva = { tipo: null, cuentaProveedorId: null, distribuidoraId: null, numero: '', fecha: '', vencimiento: '', monto: null, notaCredito: false };
      component.guardarFactura();
      expect(facturaService.crearFactura).not.toHaveBeenCalled();
    });

    it('saves a factura de compra and reloads', () => {
      component.nueva = { tipo: 'COMPRA', cuentaProveedorId: null, distribuidoraId: 5, numero: 'FC-1', fecha: '2026-01-01', vencimiento: '', monto: 1000, notaCredito: false };
      facturaService.buscar.calls.reset();

      component.guardarFactura();

      expect(facturaService.crearFactura).toHaveBeenCalledWith(component.nueva as any);
      expect(component.showNuevaFactura).toBeFalse();
      expect(facturaService.buscar).toHaveBeenCalled();
    });

    it('shows an error when the server rejects it', () => {
      facturaService.crearFactura.and.returnValue(throwError(() => ({ error: { message: 'Tipo invalido' } })));
      spyOn(Swal, 'fire');
      component.nueva = { tipo: 'COMPRA', cuentaProveedorId: null, distribuidoraId: 5, numero: 'FC-1', fecha: '', vencimiento: '', monto: 1000, notaCredito: false };

      component.guardarFactura();

      expect(Swal.fire).toHaveBeenCalled();
      expect(component.guardando).toBeFalse();
    });

    /** El reclamo original: no se podia corregir el monto de una factura ya cargada. */
    it('updates instead of creating when editandoId is set', () => {
      component.editandoId = 10;
      component.nueva = { tipo: 'COMPRA', cuentaProveedorId: null, distribuidoraId: 5, numero: 'FC-1', fecha: '2026-01-01', vencimiento: '', monto: 1500, notaCredito: false };
      facturaService.buscar.calls.reset();

      component.guardarFactura();

      expect(facturaService.actualizarFactura).toHaveBeenCalledWith(10, component.nueva);
      expect(facturaService.crearFactura).not.toHaveBeenCalled();
      expect(component.editandoId).toBeNull();
      expect(facturaService.buscar).toHaveBeenCalled();
    });
  });

  describe('editarFactura', () => {
    it('opens the panel pre-filled from the factura, in edit mode', () => {
      const factura = {
        id: 7, tipo: 'COMPRA', cuentaProveedor: null, distribuidora: { id: 5, descripcion: 'Luongo' },
        numero: 'FC-9', fecha: new Date('2026-01-10'), vencimiento: new Date('2026-02-10'), monto: 800, notaCredito: false
      };

      component.editarFactura(factura as any);

      expect(component.editandoId).toBe(7);
      expect(component.showNuevaFactura).toBeTrue();
      expect(component.nueva.tipo).toBe('COMPRA');
      expect(component.nueva.distribuidoraId).toBe(5);
      expect(component.nueva.numero).toBe('FC-9');
      expect(component.nueva.monto).toBe(800);
    });
  });

  describe('toggleNuevaFactura', () => {
    it('drops editandoId when the panel is closed or reopened for a new factura', () => {
      component.editandoId = 10;
      component.toggleNuevaFactura();
      expect(component.editandoId).toBeNull();
    });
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

    it('does not mention the gasto for CONSIGNACION', async () => {
      spyOn(Swal, 'fire').and.returnValues(
        Promise.resolve({ value: '2026-01-15' } as any),
        Promise.resolve({ value: 'EFECTIVO' } as any)
      );

      component.marcarPagada({ id: 10, tipo: 'CONSIGNACION' } as any);
      await Promise.resolve();

      expect(Swal.fire).toHaveBeenCalledWith(jasmine.objectContaining({ text: undefined }));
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
        tipo: 'COMPRA', cuentaProveedorId: null, distribuidoraId: 5, numero: 'NC-1',
        fecha: '2026-01-01', vencimiento: '', monto: 300, notaCredito: true
      };

      component.guardarFactura();

      expect(facturaService.crearFactura).toHaveBeenCalledWith(component.nueva as any);
    });
  });

  describe('destinatario', () => {
    it('shows the cuenta de proveedor distribuidora and titular when present', () => {
      const factura = { cuentaProveedor: { distribuidora: { descripcion: 'SBS' }, titular: 'SERGIO' } };
      expect(component.destinatario(factura as any)).toBe('SBS (SERGIO)');
    });

    it('falls back to the factura distribuidora for COMPRA', () => {
      const factura = { cuentaProveedor: null, distribuidora: { descripcion: 'Luongo' } };
      expect(component.destinatario(factura as any)).toBe('Luongo');
    });
  });

  describe('formatPrecio', () => {
    /** El reclamo original: la pantalla redondeaba y escondia los centavos. */
    it('always shows two decimals, never rounds them away', () => {
      expect(component.formatPrecio(1234.5)).toBe('$ 1.234,50');
      expect(component.formatPrecio(1000)).toBe('$ 1.000,00');
    });
  });
});
