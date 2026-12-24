import { waitForAsync, ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { PedidosComponent } from './pedidos.component';
import { PedidosService } from '../../providers/pedidos.service';
import { PrintPedidoService } from '../../providers/print-pedido.service';
import { PedidoLibrosPipe } from '../../pipes/pedido-libros.pipe';
import { of, throwError, Subject } from 'rxjs';
import { BsModalService } from 'ngx-bootstrap/modal';
import { UrlEstadoService } from '../../services/url-estado.service';

describe('PedidosComponent', () => {
  let component: PedidosComponent;
  let fixture: ComponentFixture<PedidosComponent>;
  let pedidosService: any;
  let printService: any;
  let urlParams: any;
  let urlEstado: any;
  let modalService: any;
  let cerrado: Subject<any>;

  beforeEach(waitForAsync(() => {
    urlParams = {};
    urlEstado = { leer: () => urlParams, escribir: jasmine.createSpy('escribir'),
                  abrirDetalle: jasmine.createSpy('abrirDetalle'), cerrarDetalle: jasmine.createSpy('cerrarDetalle') };
    cerrado = new Subject<any>();
    modalService = { show: jasmine.createSpy('show').and.returnValue({ hide: () => {}, onHidden: cerrado }),
                     hide: jasmine.createSpy('hide') };
    pedidosService = {
      buscarPedidos: jasmine.createSpy('buscarPedidos').and.returnValue(of([])),
      getPedidoProjection: jasmine.createSpy('getPedidoProjection').and.returnValue(of({ id: 5, pedidoItems: [] }))
    };
    printService = {
      imprimirPedido: jasmine.createSpy('imprimirPedido'),
      isPrinting: false
    };

    TestBed.configureTestingModule({
      declarations: [PedidosComponent, PedidoLibrosPipe],
      imports: [FormsModule],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: PedidosService, useValue: pedidosService },
        { provide: PrintPedidoService, useValue: printService },
        { provide: BsModalService, useValue: modalService },
        { provide: UrlEstadoService, useValue: urlEstado },
        DatePipe
      ]
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PedidosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should search on init', () => {
    expect(pedidosService.buscarPedidos).toHaveBeenCalled();
  });

  describe('buscarTermino', () => {
    it('should set loading and call service', () => {
      const mockPedidos = [{ id: 1 }, { id: 2 }];
      pedidosService.buscarPedidos.and.returnValue(of(mockPedidos));

      component.buscarTermino('test');

      expect(component.pedidos).toEqual(mockPedidos as any);
      expect(component.loading).toBe(false);
      expect(component.searchPerformed).toBe(true);
    });

    it('should handle error', () => {
      pedidosService.buscarPedidos.and.returnValue(throwError(() => ({ error: { message: 'fail' } })));

      component.buscarTermino('test');

      expect(component.loading).toBe(false);
      expect(component.error).toBe(true);
    });
  });

  describe('imprimir', () => {
    it('should call printService.imprimirPedido', () => {
      component.imprimir({ id: 5 } as any);
      expect(printService.imprimirPedido).toHaveBeenCalledWith(5);
    });
  });

  describe('dateFilter', () => {
    it('should set date range and trigger search', () => {
      pedidosService.buscarPedidos.calls.reset();

      component.dateFilter(7);

      expect(component.fromDate).toBeTruthy();
      expect(component.toDate).toBeTruthy();
      expect(pedidosService.buscarPedidos).toHaveBeenCalled();
    });

    // Drives the selected pill, so the screen shows which period is on without reading the dates.
    it('should mark the chosen preset as active', () => {
      component.dateFilter(7);
      expect(component.filtroActivo).toBe(7);

      component.dateFilter(30);
      expect(component.filtroActivo).toBe(30);
    });

    // ngOnInit calls dateFilter(0), which is what lights the "Hoy" pill on load.
    it('should mark Hoy as active on load', () => {
      expect(component.filtroActivo).toBe(0);
    });
  });
  describe('link compartible', () => {
    const crear = () => {
      fixture = TestBed.createComponent(PedidosComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
    };

    it('guarda fechas, periodo y busqueda en la URL', () => {
      component.buscarTermino('borges');
      const escrito = urlEstado.escribir.calls.mostRecent().args[0];
      expect(escrito.desde).toBe(component.fromDate);
      expect(escrito.hasta).toBe(component.toDate);
      expect(escrito.rango).toBe('0');
      expect(escrito.q).toBe('borges');
    });

    it('abre con las fechas y la busqueda del link', () => {
      urlParams = { desde: '2026-11-01', hasta: '2026-11-30', q: 'rayuela' };
      pedidosService.buscarPedidos.calls.reset();
      crear();
      expect(component.fromDate).toBe('2026-11-01');
      expect(component.termino).toBe('rayuela');
      expect(component.filtroActivo).toBeNull();
      expect(pedidosService.buscarPedidos).toHaveBeenCalledWith('rayuela', '2026-11-01', '2026-11-30');
    });

    it('abre el pedido que pide el link', fakeAsync(() => {
      urlParams = { pedido: '23971' };
      crear();
      tick();
      expect(pedidosService.getPedidoProjection).toHaveBeenCalledWith(23971);
      expect(component.pedidoAbierto).toBe(23971);
    }));

    it('al ver un pedido lo pone en el link, y al cerrarlo lo saca', () => {
      component.verPedido(5, null);
      expect(urlEstado.abrirDetalle).toHaveBeenCalledWith(jasmine.objectContaining({ pedido: 5 }), 'pedido');
      cerrado.next(null);
      expect(urlEstado.cerrarDetalle).toHaveBeenCalledWith(jasmine.objectContaining({ pedido: null }), 'pedido');
    });
  });
});
