import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, registerLocaleData } from '@angular/common';
import localeAr from '@angular/common/locales/es-AR';
import { of, throwError } from 'rxjs';

import Swal from 'sweetalert2';

import { VentasComponent } from './ventas.component';
import { VentasService } from '../../providers/ventas.service';
import { CuentaProveedorService } from '../../providers/cuenta-proveedor.service';
import { AuthService } from '../../services/auth.service';
import { UrlEstadoService } from '../../services/url-estado.service';

registerLocaleData(localeAr);

const RESUMEN = { cantidadVentas: 2, unidades: 5, total: 1000, ticketPromedio: 500 };
const POR_DIA = [{ fecha: '2026-07-16', cantidadVentas: 2, unidades: 5, total: 1000 }];

describe('VentasComponent', () => {
  let component: VentasComponent;
  let fixture: ComponentFixture<VentasComponent>;
  let ventasService: any;
  let esAdmin: boolean;
  let urlParams: any;
  let urlEstado: any;

  beforeEach(waitForAsync(() => {
    esAdmin = true;
    urlParams = {};
    urlEstado = {
      leer: () => urlParams,
      escribir: jasmine.createSpy('escribir')
    };
    ventasService = {
      resumen: jasmine.createSpy('resumen').and.returnValue(of(RESUMEN)),
      ventasPorDia: jasmine.createSpy('ventasPorDia').and.returnValue(of(POR_DIA)),
      buscarVentas: jasmine.createSpy('buscarVentas').and.returnValue(of([])),
      eliminarVenta: jasmine.createSpy('eliminarVenta').and.returnValue(of({})),
      descargarReporte: jasmine.createSpy('descargarReporte').and.returnValue(
        of(new Blob(['x'], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))),
      actualizarProveedorItem: jasmine.createSpy('actualizarProveedorItem').and.returnValue(of({})),
      buscarVentasConsignacion: jasmine.createSpy('buscarVentasConsignacion').and.returnValue(of([])),
      actualizarProveedorConsignacion: jasmine.createSpy('actualizarProveedorConsignacion').and.returnValue(of({}))
    };

    TestBed.configureTestingModule({
      declarations: [VentasComponent],
      imports: [FormsModule],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: VentasService, useValue: ventasService },
        { provide: CuentaProveedorService, useValue: {
            getCuentasProveedor: jasmine.createSpy('getCuentasProveedor').and.returnValue(of([]))
          } },
        { provide: AuthService, useValue: { isAdmin: () => esAdmin } },
        { provide: UrlEstadoService, useValue: urlEstado },
        DatePipe
      ]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(VentasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('ventas en consignacion', () => {
    const CONSIGNACION = [{
      remitoId: 10, fecha: '2026-12-10T15:00:00.000+00:00', comercio: 'Hotel Costa Azul', pagado: false, total: 3000,
      comision: 20, neto: 2400,
      items: [{ id: 13, libro: 'El Principito', isbn: '978', cantidad: 3, precio: 1000, cuentaProveedor: null,
        margenPct: null, facturado: false }]
    }];

    beforeEach(() => {
      ventasService.buscarVentas.and.returnValue(of([{ id: 10, fecha: '2026-12-09T15:00:00.000+00:00', total: 500,
        medioPago: 'EFECTIVO', items: [{ id: 1, libro: 'Otro', cantidad: 1, precio: 500 }] }]));
      ventasService.buscarVentasConsignacion.and.returnValue(of(CONSIGNACION));
      component.buscar();
      fixture.detectChanges();
    });

    it('aparecen en el listado junto a las de mostrador, la mas nueva primero', () => {
      expect(component.ventas.length).toBe(2);
      expect(component.ventas[0].consignacion).toBeTrue();
      expect(component.ventas[0].cliente.nombre).toBe('Hotel Costa Azul');
      expect(fixture.nativeElement.textContent).toContain('Consignación');
    });

    /** El total de tapa solo se leia como si hubiera entrado entero a Caja: se muestra el neto. */
    it('muestra el neto que paga el comercio, sin la comision', () => {
      expect(component.ventas[0].neto).toBe(2400);
      const texto = fixture.nativeElement.textContent;
      expect(texto).toContain('neto $ 2.400');
      expect(texto).toContain('20% del comercio');
    });

    it('una venta y un remito con el mismo numero se expanden por separado', () => {
      component.toggleExpandir(component.ventas[0]);
      expect(component.isExpandida(component.ventas[0])).toBeTrue();
      expect(component.isExpandida(component.ventas[1])).toBeFalse();
    });

    it('cambiar el proveedor de un libro en consignacion usa el endpoint de remitos', () => {
      const fila = component.ventas[0];
      component.toggleExpandir(fila);
      const item = fila.items[0];
      item.cuentaProveedor = { id: 3 };
      component.cambiarProveedor(item);
      expect(ventasService.actualizarProveedorConsignacion).toHaveBeenCalledWith(13, 3, null);
      expect(ventasService.actualizarProveedorItem).not.toHaveBeenCalled();
    });

    it('si falla la consulta de consignacion, igual muestra las de mostrador', () => {
      ventasService.buscarVentasConsignacion.and.returnValue(throwError(() => ({ status: 500 })));
      component.buscar();
      expect(component.ventas.length).toBe(1);
      expect(component.error).toBeFalse();
    });
  });

  /** Un empleado ve el historial, pero no pide (ni ve) totales, estadisticas, Excel ni lo contable. */
  describe('como empleado (no admin)', () => {
    beforeEach(() => {
      esAdmin = false;
      ventasService.resumen.calls.reset();
      ventasService.ventasPorDia.calls.reset();
      ventasService.buscarVentas.calls.reset();
      ventasService.buscarVentas.and.returnValue(of([{ id: 1, total: 300, items: [{ libro: 'L', cantidad: 1, precio: 300 }] }]));
      fixture = TestBed.createComponent(VentasComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('arranca con hoy y ayer, y sin rangos mas largos ni fechas a mano', () => {
      expect(component.filtroActivo).toBe('hoyYAyer');
      const ayer = new Date();
      ayer.setDate(ayer.getDate() - 1);
      expect(component.fromDate).toBe(TestBed.inject(DatePipe).transform(ayer, 'yyyy-MM-dd'));
      expect(component.toDate).toBe(TestBed.inject(DatePipe).transform(new Date(), 'yyyy-MM-dd'));
      const html: string = fixture.nativeElement.textContent;
      expect(html).not.toContain('Ultimo Mes');
      expect(fixture.nativeElement.querySelector('input[type=date]')).toBeNull();
    });

    it('carga solo el listado', () => {
      expect(ventasService.buscarVentas).toHaveBeenCalled();
      expect(ventasService.resumen).not.toHaveBeenCalled();
      expect(ventasService.ventasPorDia).not.toHaveBeenCalled();
      expect(component.ventas.length).toBe(1);
    });

    it('no muestra Excel, ventas por dia ni el boton de borrar', () => {
      const html: string = fixture.nativeElement.textContent;
      expect(html).not.toContain('Descargar Excel');
      expect(html).not.toContain('Ventas por dia');
      expect(fixture.nativeElement.querySelector('button[title="Eliminar venta"]')).toBeNull();
    });
  });

  describe('unidades', () => {
    /**
     * The reported confusion: one title bought in twos is ONE line but TWO books. Reporting the
     * line count under a "Libros" heading read as "1 book sold".
     */
    it('counts books, not lines, when one title is bought several times', () => {
      const venta = { items: [{ cantidad: 2, precio: 100 }] };
      expect(component.unidades(venta)).toBe(2);
    });

    it('sums the quantities across lines', () => {
      const venta = { items: [{ cantidad: 2 }, { cantidad: 1 }, { cantidad: 3 }] };
      expect(component.unidades(venta)).toBe(6);
    });

    /** Must agree with the summary and per-day figures, which sum cantidad server-side. */
    it('agrees with the per-day and summary totals for the same sales', () => {
      const ventas = [
        { items: [{ cantidad: 2 }, { cantidad: 1 }] },
        { items: [{ cantidad: 2 }] }
      ];
      const totalDeLaGrilla = ventas.reduce((t, v) => t + component.unidades(v), 0);
      expect(totalDeLaGrilla).toBe(RESUMEN.unidades);
      expect(totalDeLaGrilla).toBe(POR_DIA[0].unidades);
    });

    it('handles a sale with no items', () => {
      expect(component.unidades({ items: [] })).toBe(0);
      expect(component.unidades({})).toBe(0);
      expect(component.unidades(null)).toBe(0);
    });
  });

  describe('descargar', () => {
    it('requests the report for the current filter and saves it', () => {
      component.fromDate = '2026-07-01';
      component.toDate = '2026-07-17';
      component.termino = 'sara';
      const clickSpy = jasmine.createSpy('click');
      spyOn(document, 'createElement').and.returnValue({ click: clickSpy, href: '', download: '' } as any);
      spyOn(window.URL, 'createObjectURL').and.returnValue('blob:fake');
      const revoke = spyOn(window.URL, 'revokeObjectURL');

      component.descargar();

      expect(ventasService.descargarReporte).toHaveBeenCalledWith('sara', '2026-07-01', '2026-07-17');
      expect(clickSpy).toHaveBeenCalled();
      expect(revoke).toHaveBeenCalledWith('blob:fake');
      expect(component.descargando).toBeFalse();
    });

    it('shows an error and clears the flag when the download fails', () => {
      ventasService.descargarReporte.and.returnValue(throwError(() => ({ status: 500 })));
      component.descargar();
      expect(component.error).toBeTrue();
      expect(component.descargando).toBeFalse();
    });

    it('ignores a second click while one download is in flight', () => {
      component.descargando = true;
      component.descargar();
      expect(ventasService.descargarReporte).not.toHaveBeenCalled();
    });
  });

  describe('eliminar', () => {
    it('deletes after confirmation and reloads so the totals update', async () => {
      spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ isConfirmed: true } as any));
      ventasService.buscarVentas.calls.reset();

      component.eliminar({ id: 5, total: 100 });
      await Promise.resolve();   // confirm resolves
      await Promise.resolve();   // delete subscribe runs

      expect(ventasService.eliminarVenta).toHaveBeenCalledWith(5);
      expect(ventasService.buscarVentas).toHaveBeenCalled();
    });

    it('does nothing when the confirmation is cancelled', async () => {
      spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ isConfirmed: false } as any));
      component.eliminar({ id: 5, total: 100 });
      await Promise.resolve();
      expect(ventasService.eliminarVenta).not.toHaveBeenCalled();
    });
  });

  describe('buscar', () => {
    it('loads the summary, the per-day report and the list', () => {
      expect(ventasService.resumen).toHaveBeenCalled();
      expect(ventasService.ventasPorDia).toHaveBeenCalled();
      expect(ventasService.buscarVentas).toHaveBeenCalled();
      expect(component.resumen).toEqual(RESUMEN);
      expect(component.porDia).toEqual(POR_DIA);
    });

    it('reports an error without leaving the spinner up', () => {
      ventasService.buscarVentas.and.returnValue(throwError(() => ({ error: { message: 'boom' } })));
      component.buscar();
      expect(component.error).toBeTrue();
      expect(component.errMessage).toBe('boom');
      expect(component.loading).toBeFalse();
    });
  });

  describe('dateFilter presets', () => {
    /**
     * Fecha calendario LOCAL, no UTC. El componente formatea con DatePipe, que es local a
     * proposito: en un reporte de caja "Hoy" tiene que significar hoy en el local. Armar la
     * expectativa con toISOString() comparaba UTC contra local, asi que en UTC-3 estos tests
     * fallaban todas las noches entre las 21:00 y medianoche.
     */
    const local = (d: Date) => {
      const mes = `${d.getMonth() + 1}`.padStart(2, '0');
      const dia = `${d.getDate()}`.padStart(2, '0');
      return `${d.getFullYear()}-${mes}-${dia}`;
    };
    const hoy = () => local(new Date());
    const hace = (dias: number) => {
      const d = new Date();
      d.setDate(d.getDate() - dias);
      return local(d);
    };

    it('defaults to the last month on load', () => {
      expect(component.filtroActivo).toBe('mes');
      expect(component.fromDate).toBe(hace(30));
      expect(component.toDate).toBe(hoy());
    });

    /** Today means today: both ends of the range are the same day. */
    it('Hoy asks for today only', () => {
      component.dateFilter('hoy');
      expect(component.fromDate).toBe(hoy());
      expect(component.toDate).toBe(hoy());
    });

    /**
     * The point of the preset: reading yesterday's takings must not fold today's sales in.
     * (Consulta de pedidos' Ayer spans yesterday..tomorrow, which would inflate a revenue figure.)
     */
    it('Ayer asks for yesterday only, not yesterday through today', () => {
      component.dateFilter('ayer');
      expect(component.fromDate).toBe(hace(1));
      expect(component.toDate).toBe(hace(1));
      expect(component.toDate).not.toBe(hoy());
    });

    it('Ultima Semana is a rolling window ending today', () => {
      component.dateFilter('semana');
      expect(component.fromDate).toBe(hace(7));
      expect(component.toDate).toBe(hoy());
    });

    it('Ultimo Año is a rolling window ending today', () => {
      component.dateFilter('anio');
      expect(component.fromDate).toBe(hace(365));
      expect(component.toDate).toBe(hoy());
    });

    it('searches on every preset and marks it active', () => {
      ventasService.buscarVentas.calls.reset();
      component.dateFilter('semana');
      expect(ventasService.buscarVentas).toHaveBeenCalled();
      expect(component.filtroActivo).toBe('semana');
    });

    it('drops the active pill when the dates are edited by hand', () => {
      component.dateFilter('hoy');
      expect(component.filtroActivo).toBe('hoy');
      component.onFechaChange();
      expect(component.filtroActivo).toBeNull();
    });
  });

  describe('cambiarProveedor', () => {
    it('saves the new account and resets the margin to its default', () => {
      const cuenta = { id: 2, margen: 45, descripcion: 'Cuenta 2' };
      (component as any).cuentasProveedor = [cuenta];
      const item: any = { id: 10, cuentaProveedor: { id: 2 }, margenPct: 40, _proveedorAnterior: null };

      component.cambiarProveedor(item);

      expect(ventasService.actualizarProveedorItem).toHaveBeenCalledWith(10, 2, null);
      expect(item.margenPct).toBe(45);
    });

    it('rolls back the account on screen when the server rejects it', () => {
      ventasService.actualizarProveedorItem.and.returnValue(throwError(() => ({ error: { message: 'ya facturado' } })));
      spyOn(Swal, 'fire');
      const anterior = { id: 1 };
      const item: any = { id: 10, cuentaProveedor: { id: 2 }, margenPct: 40, _proveedorAnterior: anterior };

      component.cambiarProveedor(item);

      expect(item.cuentaProveedor).toBe(anterior);
      expect(Swal.fire).toHaveBeenCalled();
    });
  });

  describe('cambiarMargen', () => {
    /** El reclamo original: al cambiar de proveedor no habia forma de pisar el margen a mano. */
    it('saves a hand-edited margin for the item\'s current provider', () => {
      const item: any = { id: 10, cuentaProveedor: { id: 2 }, margenPct: 33, _margenAnterior: 45 };

      component.cambiarMargen(item);

      expect(ventasService.actualizarProveedorItem).toHaveBeenCalledWith(10, 2, 33);
      expect(item._margenAnterior).toBe(33);
    });

    it('does nothing when the margin was not actually touched', () => {
      ventasService.actualizarProveedorItem.calls.reset();
      const item: any = { id: 10, cuentaProveedor: { id: 2 }, margenPct: 45, _margenAnterior: 45 };

      component.cambiarMargen(item);

      expect(ventasService.actualizarProveedorItem).not.toHaveBeenCalled();
    });

    it('rejects an out-of-range value without calling the server', () => {
      const item: any = { id: 10, cuentaProveedor: { id: 2 }, margenPct: 150, _margenAnterior: 45 };

      component.cambiarMargen(item);

      expect(ventasService.actualizarProveedorItem).not.toHaveBeenCalled();
      expect(item.margenPct).toBe(45);
    });

    it('rolls back on screen when the server rejects the new margin', () => {
      ventasService.actualizarProveedorItem.and.returnValue(throwError(() => ({ error: { message: 'ya facturado' } })));
      spyOn(Swal, 'fire');
      const item: any = { id: 10, cuentaProveedor: { id: 2 }, margenPct: 33, _margenAnterior: 45 };

      component.cambiarMargen(item);

      expect(item.margenPct).toBe(45);
      expect(Swal.fire).toHaveBeenCalled();
    });
  });

  describe('toggleSort', () => {
    beforeEach(() => {
      component.ventas = [{ total: 10 }, { total: 30 }, { total: 20 }];
    });

    it('cycles asc, desc, then off', () => {
      component.toggleSort('total');
      expect(component.ventas.map((v: any) => v.total)).toEqual([10, 20, 30]);

      component.toggleSort('total');
      expect(component.ventas.map((v: any) => v.total)).toEqual([30, 20, 10]);

      component.toggleSort('total');
      expect(component.sortColumn).toBeNull();
    });
  });
  describe('link compartible', () => {
    const crear = () => {
      fixture = TestBed.createComponent(VentasComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
    };

    it('guarda las fechas, el periodo y la busqueda en la URL', () => {
      component.termino = 'rayuela';
      component.buscar();

      const escrito = urlEstado.escribir.calls.mostRecent().args[0];
      expect(escrito.desde).toBe(component.fromDate);
      expect(escrito.hasta).toBe(component.toDate);
      expect(escrito.rango).toBe('mes');
      expect(escrito.q).toBe('rayuela');
    });

    it('abre con las fechas y la busqueda del link', () => {
      urlParams = { desde: '2026-12-01', hasta: '2026-12-15', q: 'borges' };
      ventasService.buscarVentas.calls.reset();
      crear();

      expect(component.fromDate).toBe('2026-12-01');
      expect(component.toDate).toBe('2026-12-15');
      expect(component.termino).toBe('borges');
      expect(component.filtroActivo).toBeNull();
      expect(ventasService.buscarVentas).toHaveBeenCalledWith('borges', '2026-12-01', '2026-12-15');
    });

    it('abre las ventas que pide el link, de mostrador y de consignacion', () => {
      ventasService.buscarVentas.and.returnValue(of([{ id: 33, fecha: '2026-12-10', items: [] },
        { id: 34, fecha: '2026-12-10', items: [] }]));
      ventasService.buscarVentasConsignacion.and.returnValue(of([{ remitoId: 33, fecha: '2026-12-09', items: [] }]));
      urlParams = { desde: '2026-12-01', hasta: '2026-12-15', abierta: 'v33,c33' };
      crear();

      const abiertas = component.ventas.filter(v => component.isExpandida(v)).map(v => component.claveDe(v));
      expect(abiertas.sort()).toEqual(['c33', 'v33']);
    });

    it('al abrir una venta la agrega al link', () => {
      const v = { id: 7, items: [] };
      component.toggleExpandir(v);
      expect(urlEstado.escribir.calls.mostRecent().args[0].abierta).toBe('v7');
      component.toggleExpandir(v);
      expect(urlEstado.escribir.calls.mostRecent().args[0].abierta).toBe('');
    });

    it('un preset de otro dia ya no se marca como activo', () => {
      urlParams = { desde: '2020-01-01', hasta: '2020-01-01', rango: 'hoy' };
      crear();
      expect(component.filtroActivo).toBeNull();
      expect(component.fromDate).toBe('2020-01-01');
    });
  });
});
