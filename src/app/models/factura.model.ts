import { CuentaProveedorModel } from './cuenta-proveedor.model';

/**
 * Factura real que una distribuidora le manda a la libreria por libros que ya vendio, de las
 * cuentas de proveedor que venden primero y facturan despues. No hay remito ni stock de por
 * medio: esta es la unica deuda real, con fecha de vencimiento.
 */
export class FacturaModel {
  id: number;
  cuentaProveedor: CuentaProveedorModel;
  numero: string;
  fecha: Date;
  vencimiento: Date;
  monto: number;
  pagada = false;
  fechaPago: Date;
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
