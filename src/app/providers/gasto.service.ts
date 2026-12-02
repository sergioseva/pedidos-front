import { Injectable } from '@angular/core';
import { CustomHttpClientService } from '../services/custom-http-client.service';
import { ConfigService } from './config.service';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { GastoModel } from '../models/gasto.model';

@Injectable({
  providedIn: 'root'
})
export class GastoService {
  private URLGastosService = '/api/gastos';

  constructor(private chttp: CustomHttpClientService,
              private config: ConfigService) {
    this.URLGastosService = `${config.baseUrl}/gastos`;
  }

  /** Todos los filtros son opcionales. Sin rango de fechas trae todos los gastos cargados. */
  buscar(fechaDesde = '', fechaHasta = '', categoria = ''): Observable<GastoModel[]> {
    const params = [
      fechaDesde ? `fechaDesde=${fechaDesde}` : '',
      fechaHasta ? `fechaHasta=${fechaHasta}` : '',
      categoria ? `categoria=${categoria}` : ''
    ].filter(p => p).join('&');
    const url = `${this.URLGastosService}${params ? '?' + params : ''}`;
    return this.chttp.get(url).pipe(map((gastos: GastoModel[]) => gastos));
  }

  getGasto(id: number) {
    return this.chttp.get(`${this.URLGastosService}/${id}`);
  }

  insertGasto(gasto: GastoModel) {
    return this.chttp.post(this.URLGastosService, gasto);
  }

  updateGasto(id: number, gasto: GastoModel) {
    return this.chttp.put(`${this.URLGastosService}/${id}`, gasto);
  }

  deleteGasto(id: number) {
    return this.chttp.delete(`${this.URLGastosService}/${id}`);
  }
}
