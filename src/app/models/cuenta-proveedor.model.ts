import { DistribuidoraModel } from './distribuidora.model';

/**
 * Cuenta de una distribuidora que nos consigna stock a NOSOTROS, lo opuesto a ComercioModel (al
 * que la libreria le consigna stock). Una distribuidora puede tener mas de una cuenta -- una por
 * titular -- cuando factura con un margen distinto segun a nombre de quien va la factura.
 */
export class CuentaProveedorModel {
    id: number;
    distribuidora: DistribuidoraModel;
    /** 'SERGIO' / 'NATALIA', o vacio cuando la cuenta no distingue titular. */
    titular: string;
    /** Porcentaje que la libreria se queda de cada venta (0-100); el resto es para la distribuidora. */
    margen: number;
    activa = true;
    /**
     * Nombre para mostrar en un selector. No lo manda el backend: `etiquetaCuentaProveedor` lo
     * agrega al cargar la lista, para que un ng-select pueda usar `bindLabel="descripcion"` igual
     * que con DistribuidoraModel y ComercioModel.
     */
    descripcion?: string;

    constructor(id?: number, distribuidora?: DistribuidoraModel, titular?: string, margen?: number) {
        this.id = id;
        this.distribuidora = distribuidora;
        this.titular = titular;
        this.margen = margen;
    }
}

/**
 * Nombre para mostrar. Es una funcion y no un getter porque una lista llega como JSON plano (sin
 * los metodos de la clase), asi que un getter no estaria disponible ahi -- la misma razon por la
 * que `EstadoCuentaConsignacionComponent` arma la etiqueta de un comercio a mano.
 */
export function etiquetaCuentaProveedor(cuenta: any): string {
    if (!cuenta) {
        return '';
    }
    const base = cuenta.distribuidora ? cuenta.distribuidora.descripcion : '';
    return cuenta.titular ? `${base} (${cuenta.titular})` : base;
}

/**
 * Fila de `/cuentasproveedor/pendiente` (el resumen para el desplegable): a diferencia de
 * `CuentaProveedorModel`, el backend arma esta como una proyeccion plana y `distribuidora` viaja
 * como string, no como objeto. Mezclar las dos formas fue la causa de un bug real: la etiqueta se
 * armaba leyendo `.distribuidora.descripcion` y salia `undefined` para todas las cuentas.
 */
export interface ResumenCuentaProveedorModel {
    id: number;
    distribuidora: string;
    titular: string;
    margen: number;
    /** Total de tapa de lo vendido todavia sin asignar a ninguna factura, sin descontar el margen. */
    totalPendiente: number;
    /** Lo que se le va a facturar: el total de tapa menos el margen que se queda la libreria. */
    montoPendiente: number;
    /** Facturas pendientes de pago menos notas de credito, como "Deuda total" en Facturas. Puede ser negativo. */
    facturasSinPagar: number;
    /** facturasSinPagar + montoPendiente: todo lo que se le debe a la cuenta. */
    deudaTotal: number;
    descripcion?: string;
}

export function etiquetaResumenCuentaProveedor(cuenta: ResumenCuentaProveedorModel): string {
    if (!cuenta) {
        return '';
    }
    return cuenta.titular ? `${cuenta.distribuidora} (${cuenta.titular})` : cuenta.distribuidora;
}
