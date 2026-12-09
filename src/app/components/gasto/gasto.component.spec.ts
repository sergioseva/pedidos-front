import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { GastoComponent } from './gasto.component';
import { GastoService } from '../../providers/gasto.service';
import { Router, ActivatedRoute } from '@angular/router';
import { mockRouter, mockActivatedRoute } from '../../testing/test-helpers';
import { of, Subject, throwError } from 'rxjs';

describe('GastoComponent', () => {
  let component: GastoComponent;
  let fixture: ComponentFixture<GastoComponent>;
  let gastoService: any;
  let router: any;

  function createComponent(routeParams: any = { id: 'nuevo' }, gasto: any = {
    fecha: '2025-12-05', categoria: 'SUELDOS', monto: 870000, detalle: 'Sueldo de Marta', recurrente: true,
    medioPago: 'EFECTIVO'
  }) {
    // El beforeEach ya armo uno: reconfigurar sin resetear rompe.
    TestBed.resetTestingModule();
    gastoService = {
      getGasto: jasmine.createSpy('getGasto').and.returnValue(of(gasto)),
      insertGasto: jasmine.createSpy('insertGasto').and.returnValue(of({})),
      updateGasto: jasmine.createSpy('updateGasto').and.returnValue(of({}))
    };
    router = mockRouter();

    TestBed.configureTestingModule({
      declarations: [GastoComponent],
      imports: [ReactiveFormsModule],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        DatePipe,
        { provide: GastoService, useValue: gastoService },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: mockActivatedRoute(routeParams) }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(GastoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  beforeEach(waitForAsync(() => {
    createComponent();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should post a new gasto', () => {
    component.forma.patchValue({ fecha: '2025-12-15', categoria: 'INSUMOS', monto: 19800 });

    component.onSubmit();

    expect(gastoService.insertGasto).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/gastos']);
  });

  it('should put when editing', () => {
    createComponent({ id: '3' });

    expect(gastoService.getGasto).toHaveBeenCalledWith('3');
    component.onSubmit();

    expect(gastoService.updateGasto).toHaveBeenCalled();
    expect(gastoService.insertGasto).not.toHaveBeenCalled();
  });

  it('should load the existing gasto into the form when editing', () => {
    createComponent({ id: '3' });

    expect(component.forma.value.categoria).toBe('SUELDOS');
    expect(component.forma.value.monto).toBe(870000);
  });

  describe('doble envio', () => {
    /**
     * Mismo bug documentado para ComercioComponent/DistribuidoraComponent/ClienteComponent: dos
     * clics en Guardar antes de que vuelva la respuesta duplican el gasto.
     */
    it('should not post twice while the first request is still in flight', () => {
      const enVuelo = new Subject<any>();
      gastoService.insertGasto.and.returnValue(enVuelo.asObservable());
      component.forma.patchValue({ fecha: '2025-12-15', categoria: 'OTROS', monto: 1000 });

      component.onSubmit();
      component.onSubmit();
      component.onSubmit();

      expect(gastoService.insertGasto).toHaveBeenCalledTimes(1);
    });

    it('should mark itself as saving so the button can disable', () => {
      gastoService.insertGasto.and.returnValue(new Subject<any>().asObservable());

      component.onSubmit();

      expect(component.guardando).toBe(true);
    });

    it('should release the guard once the request completes', () => {
      const enVuelo = new Subject<any>();
      gastoService.insertGasto.and.returnValue(enVuelo.asObservable());

      component.onSubmit();
      enVuelo.next({});

      expect(component.guardando).toBe(false);
    });

    it('should release the guard when the request fails', () => {
      gastoService.insertGasto.and.returnValue(throwError(() => ({ status: 500 })));

      component.onSubmit();

      expect(component.guardando).toBe(false);
      expect(component.forma).toBeTruthy();
    });
  });

  describe('medio de pago', () => {
    /** Sin medio el gasto no descuenta de ninguna cuenta en Caja: no se puede guardar. */
    it('should be invalid without a medio de pago', () => {
      component.forma.patchValue({ fecha: '2025-12-15', categoria: 'INSUMOS', monto: 19800, medioPago: null });

      expect(component.forma.valid).toBe(false);

      component.forma.patchValue({ medioPago: 'TRANSFERENCIA_MERCADOPAGO' });
      expect(component.forma.valid).toBe(true);
    });

    it('should send the medio de pago chosen', () => {
      component.forma.patchValue({ fecha: '2025-12-15', categoria: 'INSUMOS', monto: 19800, medioPago: 'EFECTIVO' });

      component.onSubmit();

      expect(gastoService.insertGasto.calls.mostRecent().args[0].medioPago).toBe('EFECTIVO');
    });

    /** El de una factura ya sale de Caja por la factura: no pide medio. */
    it('should not require a medio for a gasto generated by a factura', () => {
      createComponent({ id: '3' }, { fecha: '2025-12-05', categoria: 'MERCADERIA', monto: 400, detalle: 'Factura F-1',
        recurrente: false, medioPago: null, facturaId: 5 });

      expect(component.deFactura).toBe(true);
      expect(component.forma.valid).toBe(true);
    });
  });
});
