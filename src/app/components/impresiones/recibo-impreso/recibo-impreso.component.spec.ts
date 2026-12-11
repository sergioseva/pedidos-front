import { of } from 'rxjs';
import { ReciboImpresoComponent } from './recibo-impreso.component';

/**
 * La logica del recibo sin renderizar el template: con pagos parciales un remito tiene varios
 * recibos y cada uno tiene que imprimir su monto y la cuenta de lo anterior y lo que queda.
 */
describe('ReciboImpresoComponent', () => {
  // Neto 2400: 3000 de tapa con 20% de comision.
  const remito = (recibos: any[]) => ({
    re_remito_k: 5, re_comision: 20, re_comercio_cm: { descripcion: 'Hotel Costa Azul' },
    items: [{ ri_cantidad: 3, ri_precio: 1000 }], recibos
  });

  function crear(params: any, recibos: any[]) {
    const route: any = { snapshot: { params } };
    const remitosService: any = { getRemito: jasmine.createSpy('getRemito').and.returnValue(of(remito(recibos))) };
    const printService: any = { onDataReady: jasmine.createSpy('onDataReady') };
    const configService: any = { getConfiguracion: () => of({ remitente: 'Libros Mario' }) };
    const component = new ReciboImpresoComponent(route, remitosService, printService, configService);
    return { component, printService };
  }

  it('should print a single full payment as before', () => {
    const { component, printService } = crear({ remitoId: 5 }, [{ rc_recibo_k: 1, rc_monto: 2400 }]);

    expect(component.montoNeto).toBe(2400);
    expect(component.montoComision).toBe(600);
    expect(component.esPagoParcial).toBe(false);
    expect(printService.onDataReady).toHaveBeenCalled();
  });

  it('should print the requested recibo with what was paid before and what is left', () => {
    const recibos = [{ rc_recibo_k: 1, rc_monto: 1000 }, { rc_recibo_k: 2, rc_monto: 800 }];
    const { component } = crear({ remitoId: 5, reciboId: '2' }, recibos);

    expect(component.recibo.rc_recibo_k).toBe(2);
    expect(component.montoNeto).toBe(800);
    expect(component.pagadoAntes).toBe(1000);
    expect(component.saldoPendiente).toBe(600);
    expect(component.esPagoParcial).toBe(true);
    // La comision sale del porcentaje, no de lo que se pago en este recibo.
    expect(component.montoComision).toBe(600);
  });

  it('should mark the first of several payments as partial', () => {
    const recibos = [{ rc_recibo_k: 1, rc_monto: 1000 }, { rc_recibo_k: 2, rc_monto: 1400 }];
    const { component } = crear({ remitoId: 5, reciboId: '1' }, recibos);

    expect(component.pagadoAntes).toBe(0);
    expect(component.saldoPendiente).toBe(1400);
    expect(component.esPagoParcial).toBe(true);
  });

  it('should take the last payment when no recibo is given', () => {
    const recibos = [{ rc_recibo_k: 1, rc_monto: 1000 }, { rc_recibo_k: 2, rc_monto: 1400 }];
    const { component } = crear({ remitoId: 5 }, recibos);

    expect(component.recibo.rc_recibo_k).toBe(2);
    expect(component.saldoPendiente).toBe(0);
  });
});
