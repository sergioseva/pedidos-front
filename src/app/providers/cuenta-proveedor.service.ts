import { Injectable } from '@angular/core';
import { CustomHttpClientService } from '../services/custom-http-client.service';
import { ConfigService } from './config.service';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { CuentaProveedorModel, ResumenCuentaProveedorModel } from '../models/cuenta-proveedor.model';

@Injectable({
  providedIn: 'root'
})
export class CuentaProveedorService {
  private URLCuentasProveedorService = '/api/cuentasproveedor';

  constructor(private chttp: CustomHttpClientService,
              private config: ConfigService) {
    this.URLCuentasProveedorService = `${config.baseUrl}/cuentasproveedor`;
  }

  getCuentasProveedor(): Observable<CuentaProveedorModel[]> {
    return this.chttp.get(this.URLCuentasProveedorService)
      .pipe(map((cuentas: CuentaProveedorModel[]) => cuentas));
  }

  /**
   * Cada cuenta con cuanto tiene hoy pendiente de facturar. Se calcula en el momento y no se
   * cachea, por la misma razon que `ComercioService.getResumenConsignacion`.
   *
   * Es una proyeccion distinta de CuentaProveedorModel: aca `distribuidora` viaja como string.
   */
  getPendienteDeFacturar(): Observable<ResumenCuentaProveedorModel[]> {
    return this.chttp.get(`${this.URLCuentasProveedorService}/pendiente`)
      .pipe(map((cuentas: ResumenCuentaProveedorModel[]) => cuentas));
  }

  getCuentaProveedor(id: number) {
    return this.chttp.get(`${this.URLCuentasProveedorService}/${id}`);
  }

  insertCuentaProveedor(cuenta: CuentaProveedorModel) {
    return this.chttp.post(this.URLCuentasProveedorService, cuenta);
  }

  updateCuentaProveedor(id: number, cuenta: CuentaProveedorModel) {
    return this.chttp.put(`${this.URLCuentasProveedorService}/${id}`, cuenta);
  }

  deleteCuentaProveedor(id: number) {
    return this.chttp.delete(`${this.URLCuentasProveedorService}/${id}`);
  }
}
