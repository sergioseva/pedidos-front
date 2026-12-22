import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import Swal from 'sweetalert2';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { VentasService } from '../../providers/ventas.service';
import { CuentaProveedorService } from '../../providers/cuenta-proveedor.service';
import { CuentaProveedorModel, etiquetaCuentaProveedor } from '../../models/cuenta-proveedor.model';
import { etiquetaMedioPago } from '../../models/medio-pago.model';
import { AuthService } from '../../services/auth.service';
import { UrlEstadoService } from '../../services/url-estado.service';

type Preset = 'hoy' | 'ayer' | 'hoyYAyer' | 'semana' | 'mes' | 'anio';
const PRESETS: Preset[] = ['hoy', 'ayer', 'hoyYAyer', 'semana', 'mes', 'anio'];

/**
 * Sales reporting for the owner. Deliberately tables, not charts: the per-day table answers
 * "how did last week go", prints, and adds no dependency.
 *
 * Un empleado (no admin) entra igual, pero solo a las ventas de hoy y de ayer, en modo lectura: sin totales ni
 * ventas por dia, sin Excel, sin borrar y sin la cuenta de proveedor/margen de cada libro. El
 * backend ya le manda las ventas sin esos datos; esto solo evita pedir lo que le va a negar.
 */
@Component({
  selector: 'app-ventas',
  templateUrl: './ventas.component.html',
  styleUrls: ['./ventas.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false
})
export class VentasComponent implements OnInit {

  ventas: any[] = [];
  porDia: any[] = [];
  resumen: any = null;

  fromDate: string;
  toDate: string;
  termino = '';

  /** Which preset is applied, so the pill can show as selected. Cleared on a manual date edit. */
  filtroActivo: string = null;

  loading = false;
  error = false;
  errMessage = '';
  searchPerformed = false;

  sortColumn: string = null;
  sortDirection: 'asc' | 'desc' | null = null;

  /** Ids de las ventas con el acordeon de libros abierto. */
  private expandidas = new Set<string>();

  /** Ventas que pidio abrir el link (?abierta=v33,c994): se abren cuando llega el listado. */
  private abiertasDelLink = new Set<string>();

  /** Para el selector de proveedor en el detalle de una venta. */
  cuentasProveedor: (CuentaProveedorModel & { descripcion: string })[] = [];

  /** Admin: ve totales, estadisticas, Excel, borrar y lo contable. El resto, solo el historial. */
  readonly esAdmin: boolean;

  constructor(private vs: VentasService,
              private cuentaProveedorService: CuentaProveedorService,
              private datePipe: DatePipe,
              private cdr: ChangeDetectorRef,
              private urlEstado: UrlEstadoService,
              auth: AuthService) {
    this.esAdmin = auth.isAdmin();
  }

  ngOnInit(): void {
    this.desdeElLink();
    if (!this.esAdmin) {
      return;
    }
    this.cuentaProveedorService.getCuentasProveedor().subscribe((cuentas: CuentaProveedorModel[]) => {
      this.cuentasProveedor = cuentas.map((c: any) => ({ ...c, descripcion: etiquetaCuentaProveedor(c) }));
      this.cdr.markForCheck();
    });
  }

  /**
   * Lo que trae la URL: un link copiado de esta pantalla muestra las mismas fechas, busqueda y
   * ventas abiertas. Las fechas van siempre explicitas: "hoy" en un link abierto manana tiene que
   * seguir mostrando lo que se vio. Sin nada en la URL, el periodo por defecto.
   */
  private desdeElLink(): void {
    const p = this.urlEstado.leer();
    this.termino = p['q'] || '';
    this.abiertasDelLink = new Set(String(p['abierta'] || '').split(',').filter(Boolean));
    if (p['desde'] || p['hasta']) {
      this.fromDate = p['desde'] || p['hasta'];
      this.toDate = p['hasta'] || p['desde'];
      // El preset solo se marca si sigue siendo el mismo rango (un "hoy" de ayer ya no lo es).
      this.filtroActivo = PRESETS.includes(p['rango']) && this.rangoDe(p['rango']).desde === this.fromDate
        && this.rangoDe(p['rango']).hasta === this.toDate ? p['rango'] : null;
      this.buscar();
      return;
    }
    // Un empleado solo puede ver hoy y ayer (el backend recorta cualquier otro rango).
    this.dateFilter(this.esAdmin ? 'mes' : 'hoyYAyer');
  }

  /** Lo que se ve ahora, en la URL. */
  private guardarEnUrl(): void {
    this.urlEstado.escribir({
      desde: this.fromDate,
      hasta: this.toDate,
      rango: this.filtroActivo,
      q: this.termino ? this.termino.trim() : null,
      abierta: [...this.expandidas].join(',')
    });
  }

  claveDe(venta: any): string {
    return this.clave(venta);
  }

  /**
   * Preset ranges. "Hoy" and "Ayer" are single days on purpose: on a till report, clicking Ayer
   * to read yesterday's takings must not silently fold today's sales into the number. (Consulta
   * de pedidos treats Ayer as "since yesterday", which reads fine for open orders but would make
   * a revenue figure wrong.) The rest are rolling windows ending today.
   *
   * The backend already covers the whole of fechaHasta (it ends the range at 23:59:59.999), so
   * there is no need for the +1 day the pedidos screen uses to reach today's rows.
   */
  dateFilter(preset: Preset): void {
    const rango = this.rangoDe(preset);
    this.filtroActivo = preset;
    this.fromDate = rango.desde;
    this.toDate = rango.hasta;
    this.buscar();
  }

  private rangoDe(preset: Preset): { desde: string, hasta: string } {
    const hoy = new Date();
    let desde = new Date();
    let hasta = new Date();

    switch (preset) {
      case 'hoy':
        desde = hoy;
        hasta = hoy;
        break;
      case 'ayer':
        desde = this.restarDias(hoy, 1);
        hasta = this.restarDias(hoy, 1);
        break;
      case 'hoyYAyer':
        desde = this.restarDias(hoy, 1);
        break;
      case 'semana':
        desde = this.restarDias(hoy, 7);
        break;
      case 'mes':
        desde = this.restarDias(hoy, 30);
        break;
      case 'anio':
        desde = this.restarDias(hoy, 365);
        break;
    }

    return {
      desde: this.datePipe.transform(desde, 'yyyy-MM-dd'),
      hasta: this.datePipe.transform(hasta, 'yyyy-MM-dd')
    };
  }

  private restarDias(fecha: Date, dias: number): Date {
    const d = new Date(fecha);
    d.setDate(d.getDate() - dias);
    return d;
  }

  /** A hand-picked range is no longer any of the presets, so drop the highlight. */
  onFechaChange(): void {
    this.filtroActivo = null;
  }

  buscar(): void {
    this.guardarEnUrl();
    this.loading = true;
    this.error = false;
    this.cdr.markForCheck();

    if (this.esAdmin) {
      this.vs.resumen(this.fromDate, this.toDate).subscribe(
        (r: any) => { this.resumen = r; this.cdr.markForCheck(); },
        (err: any) => this.fallo(err));

      this.vs.ventasPorDia(this.fromDate, this.toDate).subscribe(
        (r: any) => { this.porDia = r ?? []; this.cdr.markForCheck(); },
        (err: any) => this.fallo(err));
    }

    // Las de consignacion no pueden tirar abajo el listado de mostrador: si fallan, se muestran las otras.
    forkJoin([
      this.vs.buscarVentas(this.termino, this.fromDate, this.toDate),
      this.vs.buscarVentasConsignacion(this.termino, this.fromDate, this.toDate).pipe(catchError(() => of([])))
    ]).subscribe(
      ([mostrador, consignacion]: [any, any]) => {
        this.ventas = [...(mostrador ?? []), ...(consignacion ?? []).map((c: any) => this.comoFila(c))]
          .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
        this.aplicarOrden();
        this.loading = false;
        this.searchPerformed = true;
        this.abrirLasDelLink();
        this.cdr.markForCheck();
      },
      (err: any) => this.fallo(err));
  }

  /**
   * Una venta en consignacion (un remito de venta de un comercio) con la forma de una venta, para
   * el mismo listado: el comercio va donde va el cliente. No es una venta de mostrador: no suma en
   * los totales de arriba (se cobra al comercio) y no se borra desde aca.
   */
  private comoFila(c: any): any {
    return {
      id: c.remitoId,
      consignacion: true,
      fecha: c.fecha,
      cliente: { nombre: c.comercio },
      pagado: c.pagado,
      cobrado: c.cobrado || 0,
      total: c.total,
      // Lo que paga el comercio (y entra a Caja): el total de tapa menos su comision.
      neto: c.neto ?? c.total,
      comision: c.comision || 0,
      descuento: c.descuento || 0,
      items: (c.items ?? []).map((i: any) => ({ ...i, factura: i.facturado ? true : null }))
    };
  }

  /** Abre (una sola vez) las ventas que pedia el link y lleva la pantalla a la primera. */
  private abrirLasDelLink(): void {
    if (!this.abiertasDelLink.size) {
      return;
    }
    const pedidas = this.abiertasDelLink;
    this.abiertasDelLink = new Set();
    const encontradas = this.ventas.filter(v => pedidas.has(this.clave(v)));
    encontradas.forEach(v => {
      if (!this.isExpandida(v)) {
        this.toggleExpandir(v);
      }
    });
    if (encontradas.length) {
      setTimeout(() => document.getElementById('venta-' + this.clave(encontradas[0]))
        ?.scrollIntoView({ block: 'center' }));
    }
  }

  /** Mostrador y consignacion tienen ids de tablas distintas: la clave no puede ser solo el id. */
  private clave(venta: any): string {
    return (venta.consignacion ? 'c' : 'v') + venta.id;
  }

  private fallo(err: any): void {
    this.loading = false;
    this.error = true;
    this.errMessage = err?.error?.message ?? 'Error al obtener las ventas';
    this.cdr.markForCheck();
  }

  descargando = false;

  /** Downloads the current filtered view as an .xlsx. The bytes are fetched with the JWT header
   *  and saved via a temporary object URL, since an anchor link could not carry the token. */
  descargar(): void {
    if (this.descargando) {
      return;
    }
    this.descargando = true;
    this.cdr.markForCheck();

    this.vs.descargarReporte(this.termino, this.fromDate, this.toDate).subscribe(
      (blob: Blob) => {
        const nombre = `ventas_${this.fromDate}_a_${this.toDate}.xlsx`;
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nombre;
        a.click();
        window.URL.revokeObjectURL(url);
        this.descargando = false;
        this.cdr.markForCheck();
      },
      (err: any) => {
        this.descargando = false;
        this.error = true;
        this.errMessage = 'No se pudo generar el reporte';
        this.cdr.markForCheck();
      });
  }

  /**
   * ng-select compara por referencia salvo que se le indique otra cosa. La cuenta que ya trae un
   * item (de /ventas/search/findByAny) y las del desplegable (de /cuentasproveedor) son objetos
   * distintos aunque representen la misma cuenta, asi que sin esto el combo mostraba "Stock
   * propio" para items que en realidad ya tenian proveedor asignado y guardado.
   */
  compararCuentaProveedor(a: any, b: any): boolean {
    return a && b ? a.id === b.id : a === b;
  }

  etiquetaMedioPago(medioPago: string): string {
    return etiquetaMedioPago(medioPago);
  }

  isExpandida(venta: any): boolean {
    return this.expandidas.has(this.clave(venta));
  }

  toggleExpandir(venta: any): void {
    if (this.expandidas.has(this.clave(venta))) {
      this.expandidas.delete(this.clave(venta));
    } else {
      this.expandidas.add(this.clave(venta));
      (venta.items ?? []).forEach((i: any) => i._consignacion = !!venta.consignacion);
      // Para poder revertir en pantalla si el cambio de proveedor o de margen falla en el servidor.
      (venta.items ?? []).forEach((i: any) => {
        i._proveedorAnterior = i.cuentaProveedor;
        i._margenAnterior = i.margenPct;
      });
    }
    this.guardarEnUrl();
    this.cdr.markForCheck();
  }

  /**
   * Deleting a sale is destructive and affects the totals, so it always confirms first. Only admins
   * reach this screen (AdminGuard) and the backend re-checks the role, so the button is safe to show.
   */
  eliminar(venta: any): void {
    Swal.fire({
      title: 'Eliminar venta',
      html: `Se eliminara la venta <b>#${venta.id}</b> por <b>$${(venta.total ?? 0).toLocaleString('es-AR')}</b>.<br>Esta accion no se puede deshacer.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc3545'
    }).then(result => {
      if (!result.isConfirmed) {
        return;
      }
      this.vs.eliminarVenta(venta.id).subscribe(
        () => {
          Swal.fire({ title: 'Eliminada', text: `Venta #${venta.id} eliminada`, icon: 'success' });
          // Reload so the list, per-day table and summary totals all reflect the removal.
          this.buscar();
        },
        (err: any) => {
          Swal.fire({
            title: 'No se pudo eliminar',
            text: err?.error?.message ?? 'Error al eliminar la venta',
            icon: 'error'
          });
        });
    });
  }

  /**
   * Corrige la cuenta de proveedor de un item ya vendido. El margen vuelve al default de la
   * cuenta nueva (o queda vacio si se vuelve a stock propio); si el operador lo marco distinto
   * en la venta misma no corresponde aca, eso se corrige al asignar la factura.
   */
  cambiarProveedor(item: any): void {
    const cuentaProveedorId = item.cuentaProveedor ? item.cuentaProveedor.id : null;
    this.actualizarProveedor(item, cuentaProveedorId, null).subscribe(
      () => {
        const cuenta = this.cuentasProveedor.find(c => c.id === cuentaProveedorId);
        item.margenPct = cuenta ? cuenta.margen : null;
        item._proveedorAnterior = item.cuentaProveedor;
        item._margenAnterior = item.margenPct;
        this.cdr.markForCheck();
      },
      (err: any) => {
        // El servidor lo rechazo (por ejemplo, ya esta facturado): se deja la pantalla como estaba.
        item.cuentaProveedor = item._proveedorAnterior;
        this.cdr.markForCheck();
        Swal.fire({
          title: 'Proveedor',
          text: err?.error?.message ?? 'Error al cambiar el proveedor',
          icon: 'error'
        });
      });
  }

  /**
   * Corrige a mano el margen de un item ya asignado a una cuenta de proveedor, sin tocar la
   * cuenta: el mismo proveedor factura distinto segun el libro, y recien al cambiar la cuenta se
   * vuelve al default. Se guarda al perder el foco, como el resto de los campos editables por
   * fila, y se revierte en pantalla si el servidor lo rechaza.
   */
  cambiarMargen(item: any): void {
    if (item.margenPct === item._margenAnterior) {
      return;
    }
    if (item.margenPct == null || item.margenPct < 0 || item.margenPct > 100) {
      item.margenPct = item._margenAnterior;
      this.cdr.markForCheck();
      return;
    }
    const cuentaProveedorId = item.cuentaProveedor ? item.cuentaProveedor.id : null;
    this.actualizarProveedor(item, cuentaProveedorId, item.margenPct).subscribe(
      () => {
        item._margenAnterior = item.margenPct;
        this.cdr.markForCheck();
      },
      (err: any) => {
        item.margenPct = item._margenAnterior;
        this.cdr.markForCheck();
        Swal.fire({
          title: 'Margen',
          text: err?.error?.message ?? 'Error al cambiar el margen',
          icon: 'error'
        });
      });
  }

  /** Un libro vendido en consignacion es un item de remito, no de venta: otro endpoint, mismo criterio. */
  private actualizarProveedor(item: any, cuentaProveedorId: number | null, margenPct: number | null) {
    return item._consignacion
      ? this.vs.actualizarProveedorConsignacion(item.id, cuentaProveedorId, margenPct)
      : this.vs.actualizarProveedorItem(item.id, cuentaProveedorId, margenPct);
  }

  /**
   * Books actually sold, not lines on the ticket. One title bought in twos is 2 units on 1 line,
   * and showing the line count under a "Libros" heading read as "1 book sold". "Unidades" here
   * means the same thing it means in the summary and the per-day table: a sum of cantidad.
   */
  unidades(venta: any): number {
    return (venta?.items ?? []).reduce((total: number, i: any) => total + (i.cantidad ?? 0), 0);
  }

  toggleSort(column: string): void {
    if (this.sortColumn !== column) {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    } else if (this.sortDirection === 'asc') {
      this.sortDirection = 'desc';
    } else if (this.sortDirection === 'desc') {
      this.sortColumn = null;
      this.sortDirection = null;
    } else {
      this.sortDirection = 'asc';
    }
    this.aplicarOrden();
  }

  private aplicarOrden(): void {
    if (!this.sortColumn || !this.sortDirection) {
      return;
    }
    const col = this.sortColumn;
    const dir = this.sortDirection === 'asc' ? 1 : -1;
    this.ventas = [...this.ventas].sort((a, b) => {
      const va = this.getNestedValue(a, col);
      const vb = this.getNestedValue(b, col);
      if (va == null) { return 1; }
      if (vb == null) { return -1; }
      return va > vb ? dir : va < vb ? -dir : 0;
    });
    this.cdr.markForCheck();
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((acc, key) => acc ? acc[key] : null, obj);
  }
}
