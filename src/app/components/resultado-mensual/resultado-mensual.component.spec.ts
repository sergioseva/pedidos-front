import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { DatePipe } from '@angular/common';
import { of } from 'rxjs';

import { ResultadoMensualComponent } from './resultado-mensual.component';
import { CierreCajaService } from '../../providers/cierre-caja.service';

const cuenta = (c: string, saldoInicial: number, movimientos: number, saldoFinal: number) =>
  ({ cuenta: c, saldoInicial, movimientos, saldoFinal, contado: null, diferencia: null });

const RESULTADO = () => ({
  mes: '2026-12', ventasMostrador: 1000, ingresoComercioConsignacion: 200, margenProveedorConsignacion: 300,
  gastos: 400, resultadoNeto: 1100,
  posicion: {
    cuentas: [cuenta('EFECTIVO', 1000, 500, 1500), cuenta('BANCO', 2000, 0, 2000), cuenta('MERCADOPAGO', 0, 3000, 3000)],
    desde: '2026-12-11', conPuntoDePartida: true,
    socios: [{ socio: 'NATALIA', saldo: -700 }, { socio: 'SERGIO', saldo: 0 }],
    dolares: null, dolaresMes: null, cajaTotal: 7200, facturasPendientes: 5000, sinFacturar: 800, gananciaTotal: 1400
  }
});

describe('ResultadoMensualComponent', () => {
  let fixture: ComponentFixture<ResultadoMensualComponent>;
  let component: ResultadoMensualComponent;
  let resultado: any;

  const mostrar = () => {
    TestBed.configureTestingModule({
      declarations: [ResultadoMensualComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [DatePipe, { provide: CierreCajaService, useValue: { getResultadoMensual: () => of(resultado) } }]
    });
    fixture = TestBed.createComponent(ResultadoMensualComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };
  // Las celdas no dejan espacio entre si en el textContent: se agrega antes de cada monto.
  const limpiar = (t: string) => t.replace(/\$/g, ' $').replace(/\s+/g, ' ').replace(/US \$/g, 'US$');
  const texto = (selector: string) => limpiar(fixture.nativeElement.querySelector(selector).textContent);
  const todo = () => limpiar(fixture.nativeElement.textContent);

  beforeEach(() => resultado = RESULTADO());

  it('breaks the caja total down by account and socio', () => {
    mostrar();
    const caja = texto('#caja-total');
    expect(caja).toContain('Efectivo $ 1.500');
    expect(caja).toContain('Cuenta corriente Natalia (lo tiene de la librería) $ 700');
    // En cero se muestra igual: si no aparece, parece que falta.
    expect(caja).toMatch(/Cuenta corriente Sergio ?\$ 0/);
    expect(caja).toContain('Caja total $ 7.200');
    expect(todo()).toContain('Caja al 11/12: $ 3.000, más lo que se movió desde ese día: $ 3.500');
  });

  /** Lo vendido sin facturar se debe igual que una factura: va sumado en la misma linea. */
  it('counts what suppliers have not invoiced yet as pending payment', () => {
    mostrar();
    const ganancia = texto('#ganancia-total');
    expect(ganancia).toContain('Facturas pendientes de pago− $ 5.800');
    expect(ganancia).toContain('Ya facturado− $ 5.000');
    expect(ganancia).toContain('todavía sin facturar− $ 800');
    expect(ganancia).toContain('Ganancia total $ 1.400');
  });

  it('adds up both kinds of consignacion', () => {
    mostrar();
    expect(todo()).toContain('Ganancia de consignaciones $ 500');
  });

  it('shows the dollars apart, in dollars', () => {
    resultado.posicion.dolares = 350;
    resultado.posicion.dolaresMes = '2026-11';
    mostrar();
    expect(texto('#caja-total')).toContain('US$ 350');
  });

  it('shows no totals without a caja inicial', () => {
    Object.assign(resultado.posicion, { conPuntoDePartida: false, cajaTotal: null, gananciaTotal: null });
    resultado.posicion.cuentas.forEach((c: any) => c.saldoFinal = c.saldoInicial = null);
    mostrar();
    expect(todo()).toContain('no hay una caja inicial cargada');
    expect(texto('#ganancia-total')).not.toContain('Ganancia total');
  });

  it('still works against a backend without posicion', () => {
    delete resultado.posicion;
    mostrar();
    expect(todo()).toContain('Resultado del mes');
    expect(fixture.nativeElement.querySelector('#caja-total')).toBeNull();
  });
});
