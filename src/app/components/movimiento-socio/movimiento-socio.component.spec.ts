import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { MovimientoSocioComponent } from './movimiento-socio.component';
import { MovimientoSocioService } from '../../providers/movimiento-socio.service';
import { Router } from '@angular/router';
import { mockRouter } from '../../testing/test-helpers';
import { of, Subject, throwError } from 'rxjs';

describe('MovimientoSocioComponent', () => {
  let component: MovimientoSocioComponent;
  let fixture: ComponentFixture<MovimientoSocioComponent>;
  let movimientoSocioService: any;
  let router: any;

  beforeEach(waitForAsync(() => {
    movimientoSocioService = {
      insertMovimiento: jasmine.createSpy('insertMovimiento').and.returnValue(of({}))
    };
    router = mockRouter();

    TestBed.configureTestingModule({
      declarations: [MovimientoSocioComponent],
      imports: [ReactiveFormsModule],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        DatePipe,
        { provide: MovimientoSocioService, useValue: movimientoSocioService },
        { provide: Router, useValue: router }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MovimientoSocioComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should post a new movimiento', () => {
    component.forma.patchValue({ socio: 'SERGIO', tipo: 'RETIRO', monto: 50000, medioPago: 'EFECTIVO' });

    component.onSubmit();

    expect(movimientoSocioService.insertMovimiento).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/socios']);
  });

  it('should only show the contraparte field for pago por cuenta de otro socio', () => {
    expect(component.esPagoPorCuentaDe).toBe(false);

    component.forma.patchValue({ tipo: 'PAGO_POR_CUENTA_DE' });

    expect(component.esPagoPorCuentaDe).toBe(true);
  });

  /** La contraparte es solo informativa de ese tipo: en cualquier otro no tiene que viajar. */
  it('should drop the contraparte when the tipo is not pago por cuenta de otro socio', () => {
    component.forma.patchValue({
      socio: 'SERGIO', tipo: 'RETIRO', monto: 50000, contraparte: 'NATALIA', medioPago: 'EFECTIVO'
    });

    component.onSubmit();

    expect(movimientoSocioService.insertMovimiento.calls.mostRecent().args[0].contraparte).toBeNull();
  });

  it('should keep the contraparte when the tipo is pago por cuenta de otro socio', () => {
    component.forma.patchValue({
      socio: 'GABRIEL', tipo: 'PAGO_POR_CUENTA_DE', monto: 15000, contraparte: 'NATALIA'
    });

    component.onSubmit();

    expect(movimientoSocioService.insertMovimiento.calls.mostRecent().args[0].contraparte).toBe('NATALIA');
  });

  /** Retiro y aporte son los dos tipos que mueven la caja: son los unicos que piden medio de pago. */
  it('should require medioPago for retiro and aporte but not for the other tipos', () => {
    expect(component.esMovimientoDeCaja).toBe(false);

    component.forma.patchValue({ tipo: 'RETIRO' });
    expect(component.esMovimientoDeCaja).toBe(true);

    component.forma.patchValue({ tipo: 'COMPENSACION' });
    expect(component.esMovimientoDeCaja).toBe(false);
  });

  it('should not submit a retiro or aporte without medioPago', () => {
    component.forma.patchValue({ socio: 'SERGIO', tipo: 'RETIRO', monto: 50000 });

    component.onSubmit();

    expect(movimientoSocioService.insertMovimiento).not.toHaveBeenCalled();
  });

  it('should drop medioPago when the tipo does not move the caja', () => {
    component.forma.patchValue({
      socio: 'GABRIEL', tipo: 'PAGO_POR_CUENTA_DE', monto: 15000, contraparte: 'NATALIA', medioPago: 'EFECTIVO'
    });

    component.onSubmit();

    expect(movimientoSocioService.insertMovimiento.calls.mostRecent().args[0].medioPago).toBeNull();
  });

  describe('doble envio', () => {
    /** Mismo bug documentado para los demas formularios de alta: dos clics duplican el movimiento. */
    it('should not post twice while the first request is still in flight', () => {
      const enVuelo = new Subject<any>();
      movimientoSocioService.insertMovimiento.and.returnValue(enVuelo.asObservable());
      component.forma.patchValue({ socio: 'SERGIO', tipo: 'APORTE', monto: 1000, medioPago: 'EFECTIVO' });

      component.onSubmit();
      component.onSubmit();
      component.onSubmit();

      expect(movimientoSocioService.insertMovimiento).toHaveBeenCalledTimes(1);
    });

    it('should mark itself as saving so the button can disable', () => {
      movimientoSocioService.insertMovimiento.and.returnValue(new Subject<any>().asObservable());

      component.onSubmit();

      expect(component.guardando).toBe(true);
    });

    it('should release the guard when the request fails', () => {
      movimientoSocioService.insertMovimiento.and.returnValue(throwError(() => ({ status: 500 })));

      component.onSubmit();

      expect(component.guardando).toBe(false);
    });
  });
});
