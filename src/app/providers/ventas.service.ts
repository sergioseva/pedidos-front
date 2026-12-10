import { Injectable } from '@angular/core';
import { CustomHttpClientService } from '../services/custom-http-client.service';
import { ConfigService } from './config.service';
import { VentaModel } from '../models/venta.model';

@Injectable({
  providedIn: 'root'
})
export class VentasService {

  private URLVentasService = '/api/ventas';
  private URLCatalogosService = '/api/catalogos';

  constructor(private chttp: CustomHttpClientService,
              private config: ConfigService) {
    this.URLVentasService = `${config.baseUrl}/ventas`;
    this.URLCatalogosService = `${config.baseUrl}/catalogos`;
  }

  /** Barcode lookup. 404 means "not in the catalog", which the till turns into manual entry. */
  buscarPorIsbn(isbn: string) {
    return this.chttp.get(`${this.URLCatalogosService}/isbn/${encodeURIComponent(isbn)}`);
  }

  /** Para cuando no hay codigo de barras a mano: unos pocos resultados alcanzan, no un listado paginado completo. */
  buscarPorTitulo(termino: string) {
    return this.chttp.get(`${this.URLCatalogosService}/search/findByAny?parametro=${encodeURIComponent(termino)}&page=0&size=8`);
  }

  crearVenta(venta: VentaModel) {
    return this.chttp.post(this.URLVentasService, venta);
  }

  /** El detalle completo, con items: admin-only en el backend, tambien abierto a CONTABLE. */
  getVenta(id: number) {
    return this.chttp.get(`${this.URLVentasService}/${id}`);
  }

  buscarVentas(parametro: string, fechaDesde: string, fechaHasta: string) {
    const url = `${this.URLVentasService}/search/findByAny?parametro=${parametro ?? ''}`
      + `&fechaDesde=${fechaDesde ?? ''}&fechaHasta=${fechaHasta ?? ''}`;
    return this.chttp.get(url);
  }

  /** Lo que vendieron los comercios en consignacion en el periodo (remitos de venta), para el mismo listado. */
  buscarVentasConsignacion(parametro: string, fechaDesde: string, fechaHasta: string) {
    const url = `${this.URLVentasService}/consignacion?parametro=${encodeURIComponent(parametro ?? '')}`
      + `&fechaDesde=${fechaDesde ?? ''}&fechaHasta=${fechaHasta ?? ''}`;
    return this.chttp.get(url);
  }

  /** Corrige el proveedor de un libro vendido en consignacion (item de un remito de venta). */
  actualizarProveedorConsignacion(remitoItemId: number, cuentaProveedorId: number | null, margenPct: number | null = null) {
    return this.chttp.put(`${this.config.baseUrl}/remitoitems/${remitoItemId}/proveedor`, { cuentaProveedorId, margenPct });
  }

  ventasPorDia(fechaDesde: string, fechaHasta: string) {
    const url = `${this.URLVentasService}/estadisticas/porDia`
      + `?fechaDesde=${fechaDesde ?? ''}&fechaHasta=${fechaHasta ?? ''}`;
    return this.chttp.get(url);
  }

  resumen(fechaDesde: string, fechaHasta: string) {
    const url = `${this.URLVentasService}/estadisticas/resumen`
      + `?fechaDesde=${fechaDesde ?? ''}&fechaHasta=${fechaHasta ?? ''}`;
    return this.chttp.get(url);
  }

  /** Deletes a sale. Admin-only on the backend (@PreAuthorize). */
  eliminarVenta(id: number) {
    return this.chttp.delete(`${this.URLVentasService}/${id}`);
  }

  /**
   * Corrige la cuenta de proveedor de un item ya vendido. Null vuelve el item a stock propio.
   * No es un update de la venta (no existe): es la unica excepcion, acotada a esta metadata.
   */
  actualizarProveedorItem(ventaItemId: number, cuentaProveedorId: number | null, margenPct: number | null = null) {
    return this.chttp.put(`${this.config.baseUrl}/ventaitems/${ventaItemId}/proveedor`, { cuentaProveedorId, margenPct });
  }

  /** Downloads the filtered ventas as an .xlsx blob (same filter the screen is showing). */
  descargarReporte(parametro: string, fechaDesde: string, fechaHasta: string) {
    const url = `${this.URLVentasService}/reporte`
      + `?parametro=${encodeURIComponent(parametro ?? '')}`
      + `&fechaDesde=${fechaDesde ?? ''}&fechaHasta=${fechaHasta ?? ''}`;
    return this.chttp.getBlob(url);
  }
}
