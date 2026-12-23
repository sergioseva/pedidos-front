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
 * asignan libros. Se aplica a una factura de la misma cuenta (aplicadaAFacturaId): esa factura
 * sale de Caja por montoAPagar, su monto menos sus notas, que es lo que de verdad se pago.
 * aplicada sigue a aplicadaAFacturaId; las notas cargadas antes pueden tenerla en true sin
 * factura (el tilde manual de entonces) hasta que se elija a cual se aplico.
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
  /** En una nota de credito: la factura de cuyo pago se descuenta. */
  aplicadaAFacturaId: number = null;
  /** En una nota de credito aplicada: numero de esa factura y si ya se pago. Los arma el servidor. */
  aplicadaAFacturaNumero: string = null;
  aplicadaAFacturaPagada = false;
  /** En una factura: lo que suman sus notas de credito aplicadas. */
  descuentoNotasCredito = 0;
  /** En una factura: monto menos descuentoNotasCredito, lo que sale de Caja al pagarla. */
  montoAPagar: number;
  /** En una factura: lo que suman los libros que ya tiene asignados. Lo arma el servidor. */
  montoAsignado = 0;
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
