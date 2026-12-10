import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { CustomHttpClientService } from '../services/custom-http-client.service';
import { ConfigService } from './config.service';
import { DetalleCajaModel, MovimientoCajaModel, ResumenCajaModel } from '../models/caja.model';
import { SaldoInicialCajaModel, SaldosCajaModel } from '../models/saldo-caja.model';

@Injectable({
  providedIn: 'root'
})
export class CajaService {
  private URLCajaService = '/api/caja';

  constructor(private chttp: CustomHttpClientService,
              private config: ConfigService) {
    this.URLCajaService = `${config.baseUrl}/caja`;
  }

  /** Todos los filtros son opcionales. Sin rango de fechas trae todos los movimientos cargados. */
  buscar(fechaDesde = '', fechaHasta = '', medioPago = ''): Observable<MovimientoCajaModel[]> {
    const params = [
      fechaDesde ? `fechaDesde=${fechaDesde}` : '',
      fechaHasta ? `fechaHasta=${fechaHasta}` : '',
      medioPago ? `medioPago=${medioPago}` : ''
    ].filter(p => p).join('&');
    const url = `${this.URLCajaService}${params ? '?' + params : ''}`;
    return this.chttp.get(url).pipe(map((movimientos: MovimientoCajaModel[]) => movimientos));
  }

  /** Ventas de mostrador (calculadas) + movimientos manuales, agrupados por medio de pago. */
  resumen(fechaDesde: string, fechaHasta: string): Observable<ResumenCajaModel[]> {
    const url = `${this.URLCajaService}/resumen?fechaDesde=${fechaDesde}&fechaHasta=${fechaHasta}`;
    return this.chttp.get(url).pipe(map((resumen: ResumenCajaModel[]) => resumen));
  }

  /**
   * Por cuenta: con cuanto arranco el periodo, cuanto se movio y con cuanto deberia terminar. El
   * saldo final no depende del rango: es lo que deberia haber ese dia.
   */
  saldos(fechaDesde: string, fechaHasta: string): Observable<SaldosCajaModel> {
    const url = `${this.URLCajaService}/saldos?fechaDesde=${fechaDesde}&fechaHasta=${fechaHasta}`;
    return this.chttp.get(url).pipe(map((saldos: SaldosCajaModel) => saldos));
  }

  saldosIniciales(): Observable<SaldoInicialCajaModel[]> {
    return this.chttp.get(`${this.URLCajaService}/saldoinicial`).pipe(map((s: SaldoInicialCajaModel[]) => s));
  }

  /** Carga o corrige (misma fecha) lo que habia en cada cuenta al empezar ese dia. */
  guardarSaldoInicial(saldo: SaldoInicialCajaModel): Observable<SaldoInicialCajaModel> {
    return this.chttp.post(`${this.URLCajaService}/saldoinicial`, saldo).pipe(map((s: SaldoInicialCajaModel) => s));
  }

  /** Los movimientos concretos (ventas, cobros de consignacion, cargas manuales) detras del resumen. */
  detalle(fechaDesde: string, fechaHasta: string): Observable<DetalleCajaModel[]> {
    const url = `${this.URLCajaService}/detalle?fechaDesde=${fechaDesde}&fechaHasta=${fechaHasta}`;
    return this.chttp.get(url).pipe(map((detalle: DetalleCajaModel[]) => detalle));
  }

  insertMovimiento(movimiento: MovimientoCajaModel) {
    return this.chttp.post(this.URLCajaService, movimiento);
  }

  /** No hay update: un movimiento mal cargado se borra y se vuelve a cargar, nunca se reescribe. */
  deleteMovimiento(id: number) {
    return this.chttp.delete(`${this.URLCajaService}/${id}`);
  }
}
