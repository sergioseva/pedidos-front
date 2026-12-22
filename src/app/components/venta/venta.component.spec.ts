import Swal from 'sweetalert2';
import { waitForAsync, ComponentFixture, TestBed, fakeAsync, flush } from '@angular/core/testing';
import { ChangeDetectorRef, NO_ERRORS_SCHEMA } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { registerLocaleData } from '@angular/common';
import localeAr from '@angular/common/locales/es-AR';
import { of, throwError } from 'rxjs';
import { BsModalService } from 'ngx-bootstrap/modal';
// The real module, so the ng-select in the template has a value accessor and the component
// renders exactly as it does in the app.
import { NgSelectModule } from '@ng-select/ng-select';

// The template formats money as es-AR; app.module.ts registers this at bootstrap.
registerLocaleData(localeAr);

import { VentaComponent } from './venta.component';
import { VentaItemModel } from '../../models/venta.item';
import { VentasService } from '../../providers/ventas.service';
import { ClientesServiceService } from '../../providers/clientes-service.service';
import { CuentaProveedorService } from '../../providers/cuenta-proveedor.service';
import { PedidosService } from '../../providers/pedidos.service';

const LIBRO = {
  isbn: '9789871051014',
  descripcion: 'Pan y manteca',
  autor: 'Cocinero',
  editorial: 'Sudamericana',
  precio: 6477.27
};

describe('VentaComponent', () => {
  let component: VentaComponent;
  let fixture: ComponentFixture<VentaComponent>;
  let ventasService: any;
  let clientesService: any;
  let cuentaProveedorService: any;
  let modalService: any;
  let pedidosService: any;

  const PEDIDO_SENIADO = { id: 12, fecha: '2026-12-01T10:00:00', clienteId: 7, cliente: 'Ana', senia: 5000,
                           total: 20000, medioPago: 'EFECTIVO', libros: 'Rayuela' };
  const OTRO_PEDIDO = { id: 13, fecha: '2026-12-02T10:00:00', clienteId: 8, cliente: 'Beto', senia: 1000,
                        total: 4000, medioPago: 'EFECTIVO', libros: 'Ficciones' };

  beforeEach(waitForAsync(() => {
    ventasService = {
      buscarPorIsbn: jasmine.createSpy('buscarPorIsbn').and.returnValue(of(LIBRO)),
      buscarPorTitulo: jasmine.createSpy('buscarPorTitulo').and.returnValue(of({ content: [LIBRO] })),
      crearVenta: jasmine.createSpy('crearVenta').and.returnValue(of({ id: 1, total: 100 }))
    };
    clientesService = {
      getClientesPorCualquier: jasmine.createSpy('getClientesPorCualquier').and.returnValue(of([])),
      insertCliente: jasmine.createSpy('insertCliente').and.returnValue(
        of({ id: 7, nombre: 'Nuevo', telefonoMovil: '3446123456' }))
    };
    modalService = {
      show: jasmine.createSpy('show').and.returnValue({ hide: jasmine.createSpy('hide') })
    };
    cuentaProveedorService = {
      getCuentasProveedor: jasmine.createSpy('getCuentasProveedor').and.returnValue(of([]))
    };
    pedidosService = {
      getSeniasSinRetirar: jasmine.createSpy('getSeniasSinRetirar').and.returnValue(of([PEDIDO_SENIADO, OTRO_PEDIDO]))
    };

    TestBed.configureTestingModule({
      declarations: [VentaComponent],
      imports: [FormsModule, NgSelectModule],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: VentasService, useValue: ventasService },
        { provide: ClientesServiceService, useValue: clientesService },
        { provide: CuentaProveedorService, useValue: cuentaProveedorService },
        { provide: BsModalService, useValue: modalService },
        { provide: PedidosService, useValue: pedidosService }
      ]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(VentaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('onScan', () => {
    it('adds a line with the catalog data when the ISBN is found', () => {
      component.isbnScan = '9789871051014';
      component.onScan();

      expect(ventasService.buscarPorIsbn).toHaveBeenCalledWith('9789871051014');
      expect(component.venta.items.length).toBe(1);
      expect(component.venta.items[0].libro).toBe('Pan y manteca');
      expect(component.venta.items[0].precio).toBe(6477.27);
      expect(component.venta.items[0].cantidad).toBe(1);
      expect(component.venta.total).toBe(6477.27);
    });

    it('clears the input after a successful scan so the next one lands', () => {
      component.isbnScan = '9789871051014';
      component.onScan();
      expect(component.isbnScan).toBe('');
    });

    // Scanning a stack of the same title is the common case; a second line would be noise.
    it('increments the quantity on a repeat scan instead of adding a line', () => {
      component.isbnScan = '9789871051014';
      component.onScan();
      component.isbnScan = '9789871051014';
      component.onScan();

      expect(component.venta.items.length).toBe(1);
      expect(component.venta.items[0].cantidad).toBe(2);
      expect(component.venta.total).toBe(6477.27 * 2);
      // The repeat must not cost a round trip.
      expect(ventasService.buscarPorIsbn).toHaveBeenCalledTimes(1);
    });

    it('strips separators a reader may inject', () => {
      component.isbnScan = '978-987-1051014 ';
      component.onScan();
      expect(ventasService.buscarPorIsbn).toHaveBeenCalledWith('9789871051014');
    });

    it('ignores an empty scan', () => {
      component.isbnScan = '   ';
      component.onScan();
      expect(ventasService.buscarPorIsbn).not.toHaveBeenCalled();
      expect(component.venta.items.length).toBe(0);
    });

    // A reader emitting a trailing CR can fire Enter twice; without the guard the book lands twice.
    it('swallows a double Enter while a lookup is in flight', () => {
      component.buscando = true;
      component.isbnScan = '9789871051014';
      component.onScan();
      expect(ventasService.buscarPorIsbn).not.toHaveBeenCalled();
    });

    describe('when the ISBN is not in the catalog', () => {
      beforeEach(() => {
        ventasService.buscarPorIsbn.and.returnValue(throwError(() => ({ status: 404 })));
      });

      // The catalog is rebuilt on every import, so a book on the shelf can legitimately be missing.
      it('opens manual entry prefilled with the scanned ISBN rather than blocking the sale', () => {
        component.isbnScan = '9780000000000';
        component.onScan();

        expect(modalService.show).toHaveBeenCalled();
        expect(component.manualIsbn).toBe('9780000000000');
        expect(component.error).toBeFalse();
      });

      it('still clears the input', () => {
        component.isbnScan = '9780000000000';
        component.onScan();
        expect(component.isbnScan).toBe('');
      });
    });

    // Losing focus mid-stack is the worst failure: later scans type into nothing and vanish.
    it('reports a non-404 error but still clears the input', () => {
      ventasService.buscarPorIsbn.and.returnValue(throwError(() => ({ status: 500 })));
      component.isbnScan = '9789871051014';
      component.onScan();

      expect(component.error).toBeTrue();
      expect(component.isbnScan).toBe('');
      expect(component.buscando).toBeFalse();
    });
  });

  describe('manual entry', () => {
    it('adds the typed line', () => {
      component.abrirManual('9780000000000');
      component.manualLibro = 'Libro suelto';
      component.manualPrecio = 500;
      component.manualCantidad = 2;
      component.confirmarManual();

      expect(component.venta.items.length).toBe(1);
      expect(component.venta.items[0].libro).toBe('Libro suelto');
      expect(component.venta.items[0].isbn).toBe('9780000000000');
      expect(component.venta.total).toBe(1000);
    });

    it('refuses to add without a title or price', () => {
      component.abrirManual('9780000000000');
      component.manualLibro = '';
      component.manualPrecio = null;
      component.confirmarManual();
      expect(component.venta.items.length).toBe(0);
    });

    // The proactive path: add a book the clerk knows isn't in the catalog, no failed scan first.
    it('opens a blank manual form from the button, with no scan context', () => {
      component.agregarLibroManual();
      expect(component.manualDesdeScan).toBeFalse();
      expect(component.manualIsbn).toBe('');
      expect(modalService.show).toHaveBeenCalled();
    });

    it('adds a manual book with an optional ISBN and author', () => {
      component.agregarLibroManual();
      component.manualIsbn = '978-1-2345';
      component.manualLibro = 'Sin catalogo';
      component.manualAutor = 'Autora X';
      component.manualPrecio = 300;
      component.manualCantidad = 2;
      component.confirmarManual();

      expect(component.venta.items.length).toBe(1);
      expect(component.venta.items[0].isbn).toBe('97812345'); // normalized (separators stripped)
      expect(component.venta.items[0].autor).toBe('Autora X');
      expect(component.venta.total).toBe(600);
    });

    it('allows a manual book with no ISBN at all', () => {
      component.agregarLibroManual();
      component.manualLibro = 'Libro sin isbn';
      component.manualPrecio = 100;
      component.confirmarManual();

      expect(component.venta.items.length).toBe(1);
      expect(component.venta.items[0].isbn).toBe('');
    });
  });

  describe('the ticket', () => {
    beforeEach(() => {
      component.isbnScan = '9789871051014';
      component.onScan();
    });

    it('recalculates the total when a quantity is edited', () => {
      component.venta.items[0].cantidad = 3;
      component.recalcular();
      expect(component.venta.total).toBe(6477.27 * 3);
    });

    it('recalculates the total when a price is discounted', () => {
      component.venta.items[0].precio = 1000;
      component.recalcular();
      expect(component.venta.total).toBe(1000);
    });

    it('removes a line', () => {
      component.removeItem(component.venta.items[0]);
      expect(component.venta.items.length).toBe(0);
      expect(component.venta.total).toBe(0);
    });
  });

  describe('finalizar', () => {
    it('does nothing with an empty ticket', () => {
      component.finalizar();
      expect(ventasService.crearVenta).not.toHaveBeenCalled();
    });
  });

  // El cliente que retira un pedido señado paga solo el resto: la seña ya entro a Caja.
  describe('pedido señado', () => {
    it('carga los pedidos con seña sin retirar', () => {
      expect(pedidosService.getSeniasSinRetirar).toHaveBeenCalled();
      expect(component.pedidosSeniados.length).toBe(2);
      expect(component.pedidosSeniados[0].label).toContain('#12 - Ana');
      expect(component.pedidosSeniados[0].label).toContain('Rayuela');
    });

    it('con un cliente elegido ofrece solo sus pedidos', () => {
      component.clienteSeleccionado = { id: 8 };
      expect(component.pedidosSeniadosDelCliente.map(p => p.id)).toEqual([13]);
      component.clienteSeleccionado = null;
      expect(component.pedidosSeniadosDelCliente.length).toBe(2);
    });

    it('al elegirlo descuenta la seña y toma el cliente del pedido', () => {
      component.clientes = [{ id: 7, nombre: 'Ana', label: 'Ana - 1' }];
      component.venta.addItem(Object.assign(new VentaItemModel(), { isbn: '1', libro: 'Rayuela', cantidad: 1, precio: 20000 }));

      component.elegirPedidoSeniado(component.pedidosSeniados[0]);

      expect(component.venta.pedidoId).toBe(12);
      expect(component.venta.senia).toBe(5000);
      expect(component.venta.aCobrar).toBe(15000);
      expect(component.clienteSeleccionado.id).toBe(7);
    });

    it('quitarlo vuelve a cobrar el total', () => {
      component.elegirPedidoSeniado(component.pedidosSeniados[0]);
      component.elegirPedidoSeniado(null);
      expect(component.venta.pedidoId).toBeNull();
      expect(component.venta.senia).toBeNull();
    });

    it('resta un descuento en plata del total', () => {
      component.venta.addItem(Object.assign(new VentaItemModel(), { isbn: '1', libro: 'X', cantidad: 2, precio: 1000 }));
      component.venta.descuento = 150;
      component.recalcular();

      expect(component.venta.subtotal).toBe(2000);
      expect(component.venta.total).toBe(1850);
      expect(component.venta.aCobrar).toBe(1850);
      expect(component.errorDescuento).toBeNull();
    });

    it('con seña, el descuento baja lo que queda por cobrar', () => {
      component.venta.addItem(Object.assign(new VentaItemModel(), { isbn: '1', libro: 'X', cantidad: 1, precio: 27900 }));
      component.venta.senia = 14000;
      component.venta.descuento = 900;
      component.recalcular();

      expect(component.venta.total).toBe(27000);
      expect(component.venta.aCobrar).toBe(13000);
    });

    it('no deja finalizar con un descuento mayor que la venta o negativo', () => {
      component.venta.addItem(Object.assign(new VentaItemModel(), { isbn: '1', libro: 'X', cantidad: 1, precio: 1000 }));
      component.venta.medioPago = 'EFECTIVO';
      component.venta.descuento = 1000.5;
      component.recalcular();
      expect(component.errorDescuento).toContain('mayor');
      component.finalizar();
      component.venta.descuento = -1;
      expect(component.errorDescuento).toContain('negativo');
      component.finalizar();
      expect(ventasService.crearVenta).not.toHaveBeenCalled();
    });

    it('manda el descuento y lo dice al confirmar', async () => {
      spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ isConfirmed: true } as any));
      component.venta.addItem(Object.assign(new VentaItemModel(), { isbn: '1', libro: 'X', cantidad: 1, precio: 1000 }));
      component.venta.medioPago = 'EFECTIVO';
      component.venta.descuento = 200;
      component.recalcular();

      component.finalizar();
      await Promise.resolve();
      await Promise.resolve();

      const texto = (Swal.fire as jasmine.Spy).calls.first().args[0].text;
      expect(texto).toContain('descuento');
      expect(texto).toContain('Total: $800');
      expect(ventasService.crearVenta.calls.mostRecent().args[0].descuento).toBe(200);
    });

    it('no deja finalizar si la seña supera el total', () => {
      component.venta.addItem(Object.assign(new VentaItemModel(), { isbn: '1', libro: 'X', cantidad: 1, precio: 1000 }));
      component.venta.medioPago = 'EFECTIVO';
      component.elegirPedidoSeniado(component.pedidosSeniados[0]);

      expect(component.seniaSuperaTotal).toBeTrue();
      component.finalizar();
      expect(ventasService.crearVenta).not.toHaveBeenCalled();
    });
  });

  // El caso del pedido #23971: libro de 27900 con seña de 14000. Sin cargar el libro la venta
  // daba "A cobrar -14000" y no dejaba finalizar; ahora el libro se carga solo y quedan 13900.
  describe('libros del pedido señado', () => {
    const CON_LIBROS = {
      id: 20, fecha: '2026-12-14T15:32:45', clienteId: 7, cliente: 'Ana', senia: 14000, total: 27900,
      medioPago: 'TRANSFERENCIA_MERCADOPAGO', libros: 'Calma Color',
      items: [{ isbn: '9789504976905', libro: 'Calma Color', autor: 'Disney', editorial: 'PLANETA', cantidad: 1, precio: 27900 }]
    } as any;

    it('con el ticket vacio carga los libros del pedido y cobra el resto', () => {
      component.elegirPedidoSeniado(CON_LIBROS);

      expect(component.venta.items.length).toBe(1);
      expect(component.venta.items[0].libro).toBe('Calma Color');
      expect(component.venta.total).toBe(27900);
      expect(component.venta.aCobrar).toBe(13900);
      expect(component.seniaSuperaTotal).toBeFalse();
    });

    it('si ya habia libros escaneados no agrega los del pedido', () => {
      component.venta.addItem(Object.assign(new VentaItemModel(), { isbn: '1', libro: 'Otro', cantidad: 1, precio: 30000 }));

      component.elegirPedidoSeniado(CON_LIBROS);

      expect(component.venta.items.map(i => i.libro)).toEqual(['Otro']);
    });

    it('quitar el pedido saca los libros que se habian cargado de el', () => {
      component.elegirPedidoSeniado(CON_LIBROS);
      component.elegirPedidoSeniado(null);

      expect(component.venta.items.length).toBe(0);
      expect(component.venta.total).toBe(0);
    });
  });

  describe('pago dividido', () => {
    beforeEach(() => {
      component.venta.addItem(Object.assign(new VentaItemModel(), { isbn: '1', libro: 'X', cantidad: 1, precio: 13900 }));
      component.venta.medioPago = 'EFECTIVO';
      component.agregarPago();
    });

    function pagar(indice: number, medioPago: string, monto: number) {
      Object.assign(component.venta.otrosPagos[indice], { medioPago, monto });
    }

    it('no completa sola la diferencia: hay que cargar todo lo que se cobra', () => {
      pagar(0, 'TARJETA_DEBITO', 3900);
      expect(component.venta.faltaPagar).toBe(10000);
      expect(component.errorPagoDividido).toContain('Efectivo');

      component.venta.montoPrincipal = 9000;
      expect(component.venta.faltaPagar).toBe(1000);
      expect(component.errorPagoDividido).toContain('sumar');
      component.finalizar();
      expect(ventasService.crearVenta).not.toHaveBeenCalled();

      component.venta.montoPrincipal = 10001;
      expect(component.venta.faltaPagar).toBe(-1);
      expect(component.errorPagoDividido).toContain('sumar');

      component.venta.montoPrincipal = 10000;
      expect(component.errorPagoDividido).toBeNull();
    });

    it('con seña, los medios suman el resto y no el total', () => {
      component.venta.senia = 4000;
      component.venta.montoPrincipal = 6000;
      pagar(0, 'TARJETA_DEBITO', 3900);
      expect(component.errorPagoDividido).toBeNull();
    });

    it('si cambia el ticket despues de cargar los montos, vuelve a pedir que cierren', () => {
      component.venta.montoPrincipal = 10000;
      pagar(0, 'TARJETA_DEBITO', 3900);
      component.venta.items[0].cantidad = 2;
      component.recalcular();
      expect(component.venta.faltaPagar).toBe(13900);
      expect(component.errorPagoDividido).toContain('sumar');
    });

    it('acepta mas de dos medios, hasta usar todos', () => {
      component.venta.montoPrincipal = 5000;
      pagar(0, 'TARJETA_DEBITO', 3900);
      component.agregarPago();
      pagar(1, 'TARJETA_CREDITO', 5000);
      expect(component.errorPagoDividido).toBeNull();

      component.agregarPago();
      expect(component.puedeAgregarPago).toBeTrue();
      component.agregarPago();
      expect(component.puedeAgregarPago).toBeFalse();
    });

    it('dibuja una fila por medio y no ofrece los ya elegidos', () => {
      pagar(0, 'TARJETA_DEBITO', 3900);
      component.agregarPago();
      fixture.componentRef.injector.get(ChangeDetectorRef).markForCheck();
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelectorAll('select[aria-label="Otro medio de pago"]').length).toBe(2);
      expect(component.medioUsado('EFECTIVO', component.venta.otrosPagos[1])).toBeTrue();
      expect(component.medioUsado('TARJETA_DEBITO', component.venta.otrosPagos[1])).toBeTrue();
      expect(component.medioUsado('TARJETA_DEBITO', component.venta.otrosPagos[0])).toBeFalse();
      expect(component.medioUsado('EFECTIVO', null)).toBeFalse();
    });

    it('pide medios distintos y un monto en cada uno', () => {
      expect(component.errorPagoDividido).toContain('Elegí');
      pagar(0, 'EFECTIVO', null);
      expect(component.errorPagoDividido).toContain('distintos');
      pagar(0, 'TARJETA_DEBITO', null);
      expect(component.errorPagoDividido).toContain('cuánto');
    });

    it('no deja finalizar con el pago dividido incompleto', () => {
      component.finalizar();
      expect(ventasService.crearVenta).not.toHaveBeenCalled();
    });

    it('envia todas las partes y lo dice al confirmar', async () => {
      spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ isConfirmed: true } as any));
      pagar(0, 'TARJETA_DEBITO', 3900);
      component.agregarPago();
      pagar(1, 'TARJETA_CREDITO', 4000);
      component.venta.montoPrincipal = 6000;

      component.finalizar();
      await Promise.resolve();

      const texto = (Swal.fire as jasmine.Spy).calls.first().args[0].text;
      expect(texto).toContain('Efectivo: $6.000');
      expect(texto).toContain('3.900');
      expect(texto).toContain('4.000');
      const enviada = ventasService.crearVenta.calls.mostRecent().args[0];
      expect(enviada.montoPrincipal).toBe(6000);
      expect(enviada.otrosPagos).toEqual([
        { medioPago: 'TARJETA_DEBITO', monto: 3900 },
        { medioPago: 'TARJETA_CREDITO', monto: 4000 }
      ]);
    });

    it('quitar el otro medio deja todo en el principal', () => {
      component.venta.montoPrincipal = 10000;
      pagar(0, 'TARJETA_DEBITO', 3900);
      component.quitarPago(component.venta.otrosPagos[0]);

      expect(component.venta.otrosPagos).toEqual([]);
      expect(component.errorPagoDividido).toBeNull();
      expect(component.venta.montoPrincipal).toBeNull();
    });
  });

  // The customer is at the counter: sending the operator to the Clientes screen would lose the
  // half-scanned ticket, so the panel adds one inline exactly as the pedido screen does.
  describe('quick-add cliente', () => {
    it('opens a blank panel', () => {
      component.toggleNuevoCliente();
      expect(component.showNuevoCliente).toBeTrue();
      expect(component.nuevoCliente.nombre).toBeUndefined();
    });

    it('saves the cliente, selects it and closes the panel', () => {
      component.toggleNuevoCliente();
      component.nuevoCliente.nombre = 'Nuevo';
      component.nuevoCliente.telefonoMovil = '3446123456';
      component.guardarNuevoCliente();

      expect(clientesService.insertCliente).toHaveBeenCalled();
      expect(component.clienteSeleccionado.id).toBe(7);
      // The label is what ng-select renders.
      expect(component.clienteSeleccionado.label).toBe('Nuevo - 3446123456');
      expect(component.clientes.length).toBe(1);
      expect(component.showNuevoCliente).toBeFalse();
    });

    it('does not save without a nombre or telefono', () => {
      component.toggleNuevoCliente();
      component.nuevoCliente.nombre = 'Solo nombre';
      component.guardarNuevoCliente();
      expect(clientesService.insertCliente).not.toHaveBeenCalled();
    });

    it('keeps the panel open and the ticket intact when the save fails', () => {
      clientesService.insertCliente.and.returnValue(throwError(() => ({ status: 500 })));
      component.isbnScan = '9789871051014';
      component.onScan();

      component.toggleNuevoCliente();
      component.nuevoCliente.nombre = 'Nuevo';
      component.nuevoCliente.telefonoMovil = '3446123456';
      component.guardarNuevoCliente();

      expect(component.showNuevoCliente).toBeTrue();
      expect(component.guardandoCliente).toBeFalse();
      expect(component.venta.items.length).toBe(1);
    });

    // Everything on this screen must end with the scanner holding the keyboard.
    it('returns focus to the scan field after saving', fakeAsync(() => {
      const focusSpy = spyOn(component.isbnInput.nativeElement, 'focus');
      component.toggleNuevoCliente();
      component.nuevoCliente.nombre = 'Nuevo';
      component.nuevoCliente.telefonoMovil = '3446123456';
      component.guardarNuevoCliente();
      // Swal leaves its own timers behind; flush them all rather than tick a guessed amount.
      flush();
      expect(focusSpy).toHaveBeenCalled();
    }));
  });

  describe('buscar por titulo', () => {
    /** El reclamo original: no habia forma de encontrar un libro sin el codigo de barras. */
    it('toggles the panel and resets any previous search', fakeAsync(() => {
      component.resultadosTitulo = [LIBRO];
      component.tituloScan = 'algo viejo';

      component.toggleBusquedaTitulo();
      flush();

      expect(component.showBusquedaTitulo).toBeTrue();
      expect(component.tituloScan).toBe('');
      expect(component.resultadosTitulo).toEqual([]);
    }));

    it('closes and refocuses the scan field on toggle off', fakeAsync(() => {
      component.showBusquedaTitulo = true;
      const focusSpy = spyOn(component.isbnInput.nativeElement, 'focus');

      component.toggleBusquedaTitulo();
      flush();

      expect(component.showBusquedaTitulo).toBeFalse();
      expect(focusSpy).toHaveBeenCalled();
    }));

    it('does nothing with a blank term', () => {
      component.tituloScan = '   ';
      component.buscarPorTitulo();
      expect(ventasService.buscarPorTitulo).not.toHaveBeenCalled();
    });

    it('lists the results of the search', () => {
      component.tituloScan = 'pan y manteca';
      component.buscarPorTitulo();

      expect(ventasService.buscarPorTitulo).toHaveBeenCalledWith('pan y manteca');
      expect(component.resultadosTitulo).toEqual([LIBRO]);
      expect(component.busquedaTituloRealizada).toBeTrue();
    });

    it('reports no results found without leaving the spinner up', () => {
      ventasService.buscarPorTitulo.and.returnValue(of({ content: [] }));
      component.tituloScan = 'inexistente';
      component.buscarPorTitulo();

      expect(component.resultadosTitulo).toEqual([]);
      expect(component.busquedaTituloRealizada).toBeTrue();
      expect(component.buscandoTitulo).toBeFalse();
    });

    it('clears the results and flag on a server error', () => {
      ventasService.buscarPorTitulo.and.returnValue(throwError(() => ({ status: 500 })));
      component.tituloScan = 'pan y manteca';
      component.buscarPorTitulo();

      expect(component.resultadosTitulo).toEqual([]);
      expect(component.buscandoTitulo).toBeFalse();
    });

    describe('elegirResultadoTitulo', () => {
      it('adds a new line and closes the panel', () => {
        component.showBusquedaTitulo = true;
        component.resultadosTitulo = [LIBRO];

        component.elegirResultadoTitulo(LIBRO);

        expect(component.venta.items.length).toBe(1);
        expect(component.venta.items[0].isbn).toBe(LIBRO.isbn);
        expect(component.showBusquedaTitulo).toBeFalse();
        expect(component.resultadosTitulo).toEqual([]);
      });

      it('bumps the quantity instead of duplicating when the book is already on the ticket', () => {
        component.isbnScan = LIBRO.isbn;
        component.onScan();

        component.elegirResultadoTitulo(LIBRO);

        expect(component.venta.items.length).toBe(1);
        expect(component.venta.items[0].cantidad).toBe(2);
      });
    });
  });
});
