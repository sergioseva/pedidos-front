import { CuentaProveedorModel } from './cuenta-proveedor.model';
import { DistribuidoraModel } from './distribuidora.model';

export const TIPO_FACTURA_CONSIGNACION = 'CONSIGNACION';
export const TIPO_FACTURA_COMPRA = 'COMPRA';

export const TIPOS_FACTURA: { valor: string; etiqueta: string }[] = [
  { valor: TIPO_FACTURA_CONSIGNACION, etiqueta: 'Consignación (vende primero, factura después)' },
  { valor: TIPO_FACTURA_COMPRA, etiqueta: 'Compra en firme' }
];

export function etiquetaTipoFactura(tipo: string): string {
  const encontrado = TIPOS_FACTURA.find(t => t.valor === tipo);
  return encontrado ? encontrado.etiqueta : (tipo || '');
}

/**
 * Factura real de una distribuidora, de dos tipos segun `tipo`:
 * - CONSIGNACION: la distribuidora vende primero y factura despues (lleva cuentaProveedor); los
 *   libros vendidos de esa cuenta se le asignan desde "Pendientes de Facturar".
 * - COMPRA: mercaderia comprada en firme para stock propio (lleva distribuidora); no tiene libros
 *   para asignarle, y al pagarla se registra el gasto de "Mercadería" por el mismo monto.
 *
 * notaCredito es ortogonal al tipo: reduce la deuda en vez de sumarla, y no se paga ni se le
 * asignan libros -- queda aplicada apenas se carga.
 */
export class FacturaModel {
  id: number;
  tipo: string;
  cuentaProveedor: CuentaProveedorModel;
  distribuidora: DistribuidoraModel;
  numero: string;
  fecha: Date;
  vencimiento: Date;
  monto: number;
  pagada = false;
  fechaPago: Date;
  notaCredito = false;
  /** Con que se pago, elegido recien al pagar: descuenta de la Caja por ese medio. */
  medioPago: string;
}

/** Linea vendida de una cuenta de proveedor, todavia sin asignar a ninguna factura. */
export interface PendienteFacturarModel {
  ventaItemId: number;
  fechaVenta: Date;
  libro: string;
  isbn: string;
  cantidad: number;
  precio: number;
  margenPct: number;
  montoAFacturar: number;
}
