import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { CustomHttpClientService } from '../services/custom-http-client.service';
import { ConfigService } from './config.service';
import { DetalleCajaModel, MovimientoCajaModel, ResumenCajaModel } from '../models/caja.model';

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
