import { Injectable } from '@angular/core';
import { CustomHttpClientService } from '../services/custom-http-client.service';
import { ConfigService } from './config.service';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { MovimientoSocioModel, SaldoSocioModel } from '../models/movimiento-socio.model';

@Injectable({
  providedIn: 'root'
})
export class MovimientoSocioService {
  private URLMovimientosSocioService = '/api/movimientossocio';

  constructor(private chttp: CustomHttpClientService,
              private config: ConfigService) {
    this.URLMovimientosSocioService = `${config.baseUrl}/movimientossocio`;
  }

  /** Todos los filtros son opcionales. Sin rango de fechas trae todos los movimientos cargados. */
  buscar(fechaDesde = '', fechaHasta = '', socio = ''): Observable<MovimientoSocioModel[]> {
    const params = [
      fechaDesde ? `fechaDesde=${fechaDesde}` : '',
      fechaHasta ? `fechaHasta=${fechaHasta}` : '',
      socio ? `socio=${socio}` : ''
    ].filter(p => p).join('&');
    const url = `${this.URLMovimientosSocioService}${params ? '?' + params : ''}`;
    return this.chttp.get(url).pipe(map((movimientos: MovimientoSocioModel[]) => movimientos));
  }

  /** El saldo de cada socio, incluidos los que todavia no tienen ningun movimiento cargado. */
  getSaldos(): Observable<SaldoSocioModel[]> {
    return this.chttp.get(`${this.URLMovimientosSocioService}/saldos`)
      .pipe(map((saldos: SaldoSocioModel[]) => saldos));
  }

  /** El detalle completo de un movimiento: trae contraparte y detalle, que el resumen de Caja no muestra. */
  getById(id: number): Observable<MovimientoSocioModel> {
    return this.chttp.get(`${this.URLMovimientosSocioService}/${id}`)
      .pipe(map((movimiento: MovimientoSocioModel) => movimiento));
  }

  insertMovimiento(movimiento: MovimientoSocioModel) {
    return this.chttp.post(this.URLMovimientosSocioService, movimiento);
  }

  /** No hay update: un movimiento mal cargado se borra y se vuelve a cargar, nunca se reescribe. */
  deleteMovimiento(id: number) {
    return this.chttp.delete(`${this.URLMovimientosSocioService}/${id}`);
  }
}
