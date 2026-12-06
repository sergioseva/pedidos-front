import { CuentaProveedorModel } from './cuenta-proveedor.model';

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
 * Factura real de una cuenta de proveedor, de dos tipos segun `tipo` -- la misma cuenta puede
 * facturar de las dos formas segun la factura, nunca es una propiedad fija de la cuenta:
 * - CONSIGNACION: la distribuidora vende primero y factura despues; los libros vendidos de esa
 *   cuenta se le asignan desde "Pendientes de Facturar".
 * - COMPRA: mercaderia comprada en firme para stock propio; no tiene libros para asignarle, y al
 *   pagarla se registra el gasto de "Mercadería" por el mismo monto.
 *
 * notaCredito es ortogonal al tipo: reduce la deuda en vez de sumarla, y no se paga ni se le
 * asignan libros. aplicada solo tiene sentido en una nota de credito: si ya se la uso para cubrir
 * parte de un pago real, o todavia esta pendiente de usar -- es una aclaracion manual, nunca se
 * infiere de ningun pago en particular.
 */
export class FacturaModel {
  id: number;
  tipo: string;
  cuentaProveedor: CuentaProveedorModel;
  numero: string;
  fecha: Date;
  vencimiento: Date;
  monto: number;
  pagada = false;
  fechaPago: Date;
  notaCredito = false;
  aplicada = false;
  /** Con que se pago, elegido recien al pagar: descuenta de la Caja por ese medio. */
  medioPago: string;
}

export const ORIGEN_VENTA = 'VENTA';
export const ORIGEN_CONSIGNACION = 'CONSIGNACION';

/**
 * Linea vendida de una cuenta de proveedor, todavia sin asignar a ninguna factura.
 *
 * origen distingue de donde viene: VENTA es una venta de mostrador (VentaItem); CONSIGNACION es
 * un libro que un comercio vendio en consignacion por la libreria (RemitoItem de tipo
 * VENTA_CONSIGNACION), con comercio diciendo cual. itemId identifica la fila en esa tabla de
 * origen, nunca una clave global unica entre las dos.
 */
export interface PendienteFacturarModel {
  origen: string;
  itemId: number;
  comercio: string;
  fechaVenta: Date;
  libro: string;
  isbn: string;
  cantidad: number;
  precio: number;
  margenPct: number;
  montoAFacturar: number;
}
