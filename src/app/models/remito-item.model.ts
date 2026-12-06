export class RemitoItemModel {
    ri_remito_item_k: number;
    ri_nombre_libro: string;
    ri_autor: string;
    ri_editorial: string;
    ri_isbn: string;
    ri_precio: number;
    ri_cantidad: number;
    ri_factura: string;
    ri_motivo: string;
    /**
     * Cuenta de proveedor del libro, cuando la libreria lo tiene en consignacion de un
     * distribuidor y a su vez lo consigna a este comercio: al venderlo el comercio, el remito de
     * venta hereda esta misma cuenta para poder facturarlo. Vacio para un libro de stock propio.
     * Solo tiene sentido en un remito de tipo CONSIGNACION (la entrega).
     */
    cuentaProveedor: { id: number } = null;
    /** Porcentaje que la libreria se queda (0-100). Se completa con el default al elegir la cuenta. */
    margenPct: number = null;
}
