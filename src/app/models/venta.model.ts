import { VentaItemModel } from './venta.item';
import { ClienteModel } from './cliente.model';

/** La parte de una venta que se paga con un medio que no es el principal. */
export interface VentaPagoModel {
    medioPago: string;
    monto: number;
}

/**
 * The ticket being built at the counter. calcularTotal() is for display only -- the server
 * recomputes the total when the sale is recorded, and its value is the one that counts.
 */
export class VentaModel {
    id: number;
    fecha: Date;
    /** Lo vendido: la suma de las lineas menos el descuento. */
    total = 0;
    /** La suma de las lineas, antes del descuento. Solo para mostrar. */
    subtotal = 0;
    /** Descuento en plata (no porcentaje) sobre el ticket. null: sin descuento. */
    descuento: number = null;
    observaciones: string;
    cliente: ClienteModel;
    /** Uno de MEDIOS_PAGO. Obligatorio: el backend rechaza la venta sin esto. */
    medioPago: string = null;
    /**
     * Los otros medios con los que se paga, cada uno con su parte; el principal se queda con el
     * resto de lo cobrado. Vacio si se paga con un solo medio.
     */
    otrosPagos: VentaPagoModel[] = [];
    items: VentaItemModel[] = new Array();
    /** El pedido señado que el cliente retira con esta venta, si hay uno. */
    pedidoId: number = null;
    /**
     * La seña de ese pedido. La pone el servidor al registrar (copiandola del pedido); aca es solo
     * para mostrar cuanto queda por cobrar.
     */
    senia: number = null;

    addItem(item: VentaItemModel) {
        this.items.push(item);
        this.calcularTotal();
    }

    removeItem(item: VentaItemModel) {
        const index = this.items.indexOf(item, 0);
        if (index > -1) {
            this.items.splice(index, 1);
        }
        this.calcularTotal();
    }

    /** Lets a repeated scan bump the quantity instead of adding a second identical line. */
    buscarPorIsbn(isbn: string): VentaItemModel {
        return this.items.find(i => i.isbn === isbn);
    }

    /** Lo que el cliente paga ahora: el ticket menos la seña que ya dejo con el pedido. */
    get aCobrar(): number {
        return this.total - (this.senia || 0);
    }

    /** La suma de lo que se paga con los otros medios. */
    get montoOtrosPagos(): number {
        return Math.round(this.otrosPagos.reduce((suma, p) => suma + (Number(p.monto) || 0), 0) * 100) / 100;
    }

    /** Lo que entra por el medio principal: lo cobrado menos la parte de los otros medios. */
    get montoMedioPrincipal(): number {
        return Math.round((this.aCobrar - this.montoOtrosPagos) * 100) / 100;
    }

    calcularTotal() {
        this.subtotal = 0;
        this.items.forEach(i => this.subtotal += i.cantidad * i.precio);
        const descuento = Number(this.descuento) || 0;
        this.total = descuento ? Math.max(0, Math.round((this.subtotal - descuento) * 100) / 100) : this.subtotal;
    }
}
