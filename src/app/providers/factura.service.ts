import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { CustomHttpClientService } from '../services/custom-http-client.service';
import { ConfigService } from './config.service';
import { FacturaModel, PendienteFacturarModel } from '../models/factura.model';

@Injectable({
  providedIn: 'root'
})
export class FacturaService {
  private URLFacturasService = '/api/facturas';

  constructor(private chttp: CustomHttpClientService,
              private config: ConfigService) {
    this.URLFacturasService = `${config.baseUrl}/facturas`;
  }

  buscar(cuentaProveedorId: number = null, distribuidoraId: number = null, tipo: string = null): Observable<FacturaModel[]> {
    const params: string[] = [];
    if (tipo) { params.push('tipo=' + tipo); }
    if (cuentaProveedorId) { params.push('cuentaProveedorId=' + cuentaProveedorId); }
    if (distribuidoraId) { params.push('distribuidoraId=' + distribuidoraId); }
    const url = `${this.URLFacturasService}${params.length ? '?' + params.join('&') : ''}`;
    return this.chttp.get(url).pipe(map((facturas: FacturaModel[]) => facturas));
  }

  getFactura(id: number) {
    return this.chttp.get(`${this.URLFacturasService}/${id}`);
  }

  crearFactura(factura: { tipo: string; cuentaProveedorId?: number; distribuidoraId?: number;
      numero: string; fecha: string; vencimiento: string; monto: number; notaCredito?: boolean }) {
    return this.chttp.post(this.URLFacturasService, factura);
  }

  /** Solo numero, fechas y monto: el backend rechaza tocar el tipo o el destinatario aca, y cualquier edicion si ya esta pagada. */
  actualizarFactura(id: number, factura: { numero: string; fecha: string; vencimiento: string; monto: number }) {
    return this.chttp.put(`${this.URLFacturasService}/${id}`, factura);
  }

  /** Por que medio se pago: resta de la Caja por ese medio, igual que un retiro de socio. */
  marcarPagada(id: number, fechaPago: string, medioPago: string) {
    return this.chttp.post(`${this.URLFacturasService}/${id}/pagar?fechaPago=${fechaPago}&medioPago=${medioPago}`, {});
  }

  /** Solo el backend puede borrarla sin problema si todavia no tiene libros asignados. */
  deleteFactura(id: number) {
    return this.chttp.delete(`${this.URLFacturasService}/${id}`);
  }

  /** Lo vendido de una cuenta de proveedor que todavia no se asigno a ninguna factura. */
  pendientesDeFacturar(cuentaProveedorId: number = null): Observable<PendienteFacturarModel[]> {
    const url = `${this.URLFacturasService}/pendientes${cuentaProveedorId ? '?cuentaProveedorId=' + cuentaProveedorId : ''}`;
    return this.chttp.get(url).pipe(map((items: PendienteFacturarModel[]) => items));
  }

  /** Marca items vendidos como cubiertos por la factura, con margen corregido si corresponde. */
  asignar(facturaId: number, items: { ventaItemId: number; margenPct?: number }[]) {
    return this.chttp.post(`${this.URLFacturasService}/${facturaId}/asignar`, { items });
  }
}
