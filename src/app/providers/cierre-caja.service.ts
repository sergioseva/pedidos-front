import { Injectable } from '@angular/core';
import { CustomHttpClientService } from '../services/custom-http-client.service';
import { ConfigService } from './config.service';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { ResultadoMensualModel } from '../models/resultado-mensual.model';
import { CierreCajaModel, CierreCajaRequestModel } from '../models/cierre-caja.model';

@Injectable({
  providedIn: 'root'
})
export class CierreCajaService {
  private URLResultadoMensual = '/api/resultadomensual';
  private URLCierreCaja = '/api/cierrecaja';

  constructor(private chttp: CustomHttpClientService,
              private config: ConfigService) {
    this.URLResultadoMensual = `${config.baseUrl}/resultadomensual`;
    this.URLCierreCaja = `${config.baseUrl}/cierrecaja`;
  }

  /** `mes` en 'yyyy-MM' o 'yyyy-MM-dd'. */
  getResultadoMensual(mes: string): Observable<ResultadoMensualModel> {
    return this.chttp.get(`${this.URLResultadoMensual}?mes=${mes}`)
      .pipe(map((r: ResultadoMensualModel) => r));
  }

  getCierreCaja(mes: string): Observable<CierreCajaModel> {
    return this.chttp.get(`${this.URLCierreCaja}?mes=${mes}`)
      .pipe(map((c: CierreCajaModel) => c));
  }

  guardarCierreCaja(cierre: CierreCajaRequestModel): Observable<CierreCajaModel> {
    return this.chttp.post(this.URLCierreCaja, cierre) as Observable<CierreCajaModel>;
  }
}
