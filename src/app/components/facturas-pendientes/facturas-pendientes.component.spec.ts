import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { NgSelectModule } from '@ng-select/ng-select';
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import Swal from 'sweetalert2';

import { FacturasPendientesComponent } from './facturas-pendientes.component';
import { FacturaService } from '../../providers/factura.service';
import { CuentaProveedorService } from '../../providers/cuenta-proveedor.service';
import { PrintRemitoService } from '../../providers/print-remito.service';
import { ORIGEN_CONSIGNACION, ORIGEN_VENTA } from '../../models/factura.model';

const RESUMEN = [{ id: 1, distribuidora: 'Luongo', titular: null, margen: 40, totalPendiente: 2000, montoPendiente: 1200,
  facturasSinPagar: 203715, deudaTotal: 204915 }];
const PENDIENTES = [
  { origen: ORIGEN_VENTA, itemId: 10, comercio: null, fechaVenta: new Date('2026-01-01'),
    libro: 'Libro Mostrador', isbn: '111', cantidad: 2, precio: 1000, margenPct: 40, montoAFacturar: 1200 },
  { origen: ORIGEN_CONSIGNACION, itemId: 20, comercio: 'Hotel Costa Azul', fechaVenta: new Date('2026-01-02'),
    libro: 'Libro Consignado', isbn: '222', cantidad: 1, precio: 1000, margenPct: 40, montoAFacturar: 600 }
];
const FACTURAS = [
  { id: 5, tipo: 'CONSIGNACION', numero: 'F-1', fecha: new Date('2026-01-01'), vencimiento: null, monto: 1800, pagada: false }
];

describe('FacturasPendientesComponent', () => {
  let component: FacturasPendientesComponent;
  let fixture: ComponentFixture<FacturasPendientesComponent>;
  let facturaService: any;
  let cuentaProveedorService: any;
  let printService: any;
  let router: any;
  let queryParams: BehaviorSubject<any>;

  beforeEach(waitForAsync(() => {
    facturaService = {
      pendientesDeFacturar: jasmine.createSpy('pendientesDeFacturar').and.returnValue(of(PENDIENTES)),
      buscar: jasmine.createSpy('buscar').and.returnValue(of(FACTURAS)),
      asignar: jasmine.createSpy('asignar').and.returnValue(of({}))
    };

    cuentaProveedorService = {
      getPendienteDeFacturar: jasmine.createSpy('getPendienteDeFacturar').and.returnValue(of(RESUMEN))
    };

    printService = {
      imprimirPendientesFacturar: jasmine.createSpy('imprimirPendientesFacturar')
    };

    // Como el Router de verdad: navegar cambia los parametros, y la pantalla reacciona a eso.
    queryParams = new BehaviorSubject<any>({});
    router = {
      navigate: jasmine.createSpy('navigate').and.callFake((_: any[], extras: any) => queryParams.next(extras.queryParams))
    };

    TestBed.configureTestingModule({
      declarations: [FacturasPendientesComponent],
      imports: [FormsModule, NgSelectModule],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: FacturaService, useValue: facturaService },
        { provide: CuentaProveedorService, useValue: cuentaProveedorService },
        { provide: PrintRemitoService, useValue: printService },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: { queryParams } },
        DatePipe
      ]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FacturasPendientesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('el resumen muestra lo que se debe, sin el total a precio de venta al publico', () => {
    const textos = (sel: string) => Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll(sel)).map(e => e.textContent.trim());
    expect(textos('thead th')).toEqual(
      ['Distribuidora', 'Titular', 'Pendiente de facturar', 'Facturas sin pagar', 'Se le debe en total', '']);
    expect(textos('tbody tr td').length).toBe(6);
    expect(textos('tbody tr td')).not.toContain(component.formatPrecio(2000));
  });

  it('se llama resumen de cuenta en la lista y pendientes de facturacion adentro de una cuenta', () => {
    const titulo = () => fixture.nativeElement.querySelector('.section-title').textContent.trim();
    const boton = fixture.nativeElement.querySelector('tbody button');
    expect(titulo()).toBe('Resumen de Cuenta por Distribuidor');
    expect(boton.textContent.trim()).toBe('Pendientes de facturación');

    boton.click();
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(titulo()).toBe('Pendientes de Facturación');
  });

  it('should create and load the resumen on init', () => {
    expect(component).toBeTruthy();
    expect(cuentaProveedorService.getPendienteDeFacturar).toHaveBeenCalled();
    expect(component.resumen.length).toBe(1);
    expect(component.resumen[0].descripcion).toBe('Luongo');
  });

  describe('lo que se debe por cuenta', () => {
    const celdas = () => {
      fixture.detectChanges();
      return Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('tbody tr:first-child td'))
        .map(td => td.textContent.trim());
    };

    it('shows the unpaid facturas and the total next to what is still to be billed', () => {
      expect(celdas().slice(2, 5)).toEqual(['$ 1.200', '$ 203.715', '$ 204.915']);
    });

    it('puts the sign before the $ when credit notes are more than what is owed', () => {
      component.resumen[0].facturasSinPagar = -17485;
      expect(celdas()[3]).toBe('− $ 17.485');
    });
  });

  describe('elegirCuenta', () => {
    it('loads pendientes and facturas disponibles for that cuenta, marking them unselected', () => {
      component.elegirCuenta(component.resumen[0]);

      expect(facturaService.pendientesDeFacturar).toHaveBeenCalledWith(1);
      expect(component.pendientes.length).toBe(2);
      expect(component.pendientes.every(p => p.seleccionado === false)).toBeTrue();
      expect(facturaService.buscar).toHaveBeenCalledWith(1);
      expect(component.facturasDisponibles.length).toBe(1);
    });

    /** "Atras" del navegador saca el parametro: tiene que volver a la lista, no salir de la pantalla. */
    it('puts the cuenta in the URL as a new history entry, and follows it back to the list', () => {
      component.elegirCuenta(component.resumen[0]);
      const extras = router.navigate.calls.mostRecent().args[1];
      expect(extras.queryParams).toEqual({ cuenta: 1 });
      expect(extras.replaceUrl).toBeFalsy();

      queryParams.next({});
      expect(component.cuentaSeleccionada).toBeNull();
      expect(component.pendientes).toEqual([]);
    });

    it('volver goes back to the list', () => {
      component.elegirCuenta(component.resumen[0]);
      component.volver();
      expect(component.cuentaSeleccionada).toBeNull();
    });

    it('opens the detail of a direct link once the cuentas arrive', () => {
      queryParams.next({ cuenta: '1' });
      const directo = TestBed.createComponent(FacturasPendientesComponent);
      directo.detectChanges();
      expect(directo.componentInstance.cuentaSeleccionada.id).toBe(1);
      expect(directo.componentInstance.pendientes.length).toBe(2);
    });

    it('shows the list for a cuenta that does not exist', () => {
      queryParams.next({ cuenta: '999' });
      expect(component.cuentaSeleccionada).toBeNull();
    });
  });

  describe('esConsignacion', () => {
    beforeEach(() => component.elegirCuenta(component.resumen[0]));

    it('is true for a item vendido en consignacion por un comercio', () => {
      expect(component.esConsignacion(component.pendientes[1])).toBeTrue();
    });

    it('is false for a till sale', () => {
      expect(component.esConsignacion(component.pendientes[0])).toBeFalse();
    });
  });

  describe('asignar', () => {
    beforeEach(() => component.elegirCuenta(component.resumen[0]));

    /**
     * El reclamo real: un item vendido en consignacion por un comercio tiene que poder asignarse
     * igual que uno de mostrador, y el backend necesita el origen para saber de que tabla es.
     */
    it('sends origen and itemId (not the old ventaItemId) for each selected row', () => {
      component.pendientes[0].seleccionado = true;
      component.pendientes[1].seleccionado = true;
      component.facturaElegida = 5;

      component.asignar();

      expect(facturaService.asignar).toHaveBeenCalledWith(5, [
        { origen: ORIGEN_VENTA, itemId: 10, margenPct: 40 },
        { origen: ORIGEN_CONSIGNACION, itemId: 20, margenPct: 40 }
      ]);
    });

    it('does nothing with no seleccion or no factura elegida', () => {
      component.asignar();
      expect(facturaService.asignar).not.toHaveBeenCalled();

      component.pendientes[0].seleccionado = true;
      component.asignar();
      expect(facturaService.asignar).not.toHaveBeenCalled();
    });

    it('reloads pendientes and resumen on success', () => {
      component.pendientes[0].seleccionado = true;
      component.facturaElegida = 5;
      facturaService.pendientesDeFacturar.calls.reset();
      cuentaProveedorService.getPendienteDeFacturar.calls.reset();

      component.asignar();

      expect(facturaService.pendientesDeFacturar).toHaveBeenCalled();
      expect(cuentaProveedorService.getPendienteDeFacturar).toHaveBeenCalled();
      expect(component.facturaElegida).toBeNull();
    });

    it('shows an error and keeps asignando false when the server rejects it', () => {
      facturaService.asignar.and.returnValue(throwError(() => ({ error: { message: 'No corresponde' } })));
      spyOn(Swal, 'fire');
      component.pendientes[0].seleccionado = true;
      component.facturaElegida = 5;

      component.asignar();

      expect(Swal.fire).toHaveBeenCalled();
      expect(component.asignando).toBeFalse();
    });
  });

  describe('imprimir', () => {
    beforeEach(() => component.elegirCuenta(component.resumen[0]));

    /** La libreria puede no querer reportar todo: imprime solo lo marcado, no la cuenta entera. */
    it('prints only the selected rows, with the cuenta label', () => {
      component.pendientes[1].seleccionado = true;

      component.imprimir();

      expect(printService.imprimirPendientesFacturar).toHaveBeenCalledWith(
        component.cuentaSeleccionada.descripcion, [component.pendientes[1]]);
    });

    it('does nothing with no seleccion', () => {
      component.imprimir();
      expect(printService.imprimirPendientesFacturar).not.toHaveBeenCalled();
    });
  });

  describe('seleccion helpers', () => {
    beforeEach(() => component.elegirCuenta(component.resumen[0]));

    it('toggleTodos marks every row', () => {
      component.toggleTodos(true);
      expect(component.pendientes.every(p => p.seleccionado)).toBeTrue();
      expect(component.algunoSeleccionado).toBeTrue();

      component.toggleTodos(false);
      expect(component.algunoSeleccionado).toBeFalse();
    });

    it('totalSeleccionado sums only the checked rows', () => {
      component.pendientes[1].seleccionado = true;
      expect(component.totalSeleccionado).toBe(600);
    });
  });

  describe('diferencia con la factura elegida', () => {
    const aviso = () => {
      fixture.detectChanges();
      const el = fixture.nativeElement.querySelector('#diferencia-factura');
      return el ? el.textContent.replace(/\s+/g, ' ').trim() : null;
    };
    beforeEach(() => component.elegirCuenta(component.resumen[0]));

    it('shows nothing until there is both a factura and a seleccion', () => {
      expect(aviso()).toBeNull();
      component.facturaElegida = 5;
      expect(aviso()).toBeNull();
    });

    /** El caso real: quedo un libro sin tildar y nada en la pantalla lo decia. */
    it('says how much is missing when a book was left out', () => {
      component.facturaElegida = 5;
      component.pendientes[0].seleccionado = true;
      expect(component.diferencia).toBe(600);
      expect(aviso()).toContain('Faltan: $ 600');
    });

    it('says how much is over', () => {
      component.facturasDisponibles[0].monto = 1000;
      component.facturaElegida = 5;
      component.toggleTodos(true);
      expect(aviso()).toContain('Sobran: $ 800');
    });

    it('matches exactly, and also with a difference of cents from rounded prices', () => {
      component.facturaElegida = 5;
      component.toggleTodos(true);
      expect(aviso()).toMatch(/Coincide$/);

      component.facturasDisponibles[0].monto = 1799.4;
      expect(component.coincide).toBeTrue();
      expect(aviso()).toContain('Coincide (diferencia de $ 0,6 por redondeo)');
    });

    it('counts what the factura already had assigned', () => {
      component.facturasDisponibles[0].montoAsignado = 1200;
      component.facturaElegida = 5;
      component.pendientes[1].seleccionado = true;
      expect(component.diferencia).toBe(0);
      expect(aviso()).toContain('Ya asignado: $ 1.200');
    });

    it('follows a margen corrected by hand, and goes back when it is cleared', () => {
      component.facturaElegida = 5;
      component.toggleTodos(true);
      component.cambiarMargen(component.pendientes[1], 50);
      expect(component.pendientes[1].montoAFacturar).toBe(500);
      expect(component.diferencia).toBe(100);

      component.cambiarMargen(component.pendientes[1], null);
      expect(component.diferencia).toBe(0);
    });
  });

  describe('error handling', () => {
    it('surfaces a backend error message when loading the resumen fails', () => {
      cuentaProveedorService.getPendienteDeFacturar.and.returnValue(throwError(() => ({ error: { message: 'Caido' } })));

      component.cargarResumen();

      expect(component.error).toBeTrue();
      expect(component.errMessage).toBe('Caido');
    });
  });
});
