import { AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { BsModalRef, BsModalService } from 'ngx-bootstrap/modal';
import Swal from 'sweetalert2';

import { VentaModel, VentaPagoModel } from '../../models/venta.model';
import { VentaItemModel } from '../../models/venta.item';
import { ClienteModel } from '../../models/cliente.model';
import { VentasService } from '../../providers/ventas.service';
import { ClientesServiceService } from '../../providers/clientes-service.service';
import { CuentaProveedorService } from '../../providers/cuenta-proveedor.service';
import { CuentaProveedorModel, etiquetaCuentaProveedor } from '../../models/cuenta-proveedor.model';
import { MEDIOS_PAGO } from '../../models/medio-pago.model';
import { PedidosService } from '../../providers/pedidos.service';
import { PedidoSeniaModel } from '../../models/pedido-senia.model';

/**
 * The till. Everything here is built around a barcode reader, which behaves as a keyboard that
 * types the digits and presses Enter -- so the scan field must hold focus at all times and the
 * mouse must never be required to ring up a sale.
 */
@Component({
  selector: 'app-venta',
  templateUrl: './venta.component.html',
  styleUrls: ['./venta.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false
})
export class VentaComponent implements OnInit, AfterViewInit {

  @ViewChild('isbnInput') isbnInput: ElementRef<HTMLInputElement>;
  @ViewChild('tituloInput') tituloInput: ElementRef<HTMLInputElement>;
  @ViewChild('manualTemplate') manualTemplate: TemplateRef<any>;

  venta = new VentaModel();
  isbnScan = '';
  buscando = false;
  guardando = false;
  error = false;
  errMessage = '';

  clientes: any[] = [];
  clienteSeleccionado: any = null;

  /** Para el selector opcional de cuenta de proveedor en cada linea. */
  cuentasProveedor: (CuentaProveedorModel & { descripcion: string })[] = [];

  mediosPago = MEDIOS_PAGO;

  /** Pedidos señados sin retirar (todos); la lista que se ofrece se filtra por el cliente elegido. */
  pedidosSeniados: (PedidoSeniaModel & { label: string })[] = [];
  pedidoSeniado: PedidoSeniaModel & { label: string } = null;
  /** Los items que se cargaron solos al elegir el pedido: se sacan si se cambia de pedido. */
  private itemsDelPedido: VentaItemModel[] = [];

  // Quick-add cliente, same inline panel the pedido screen uses.
  showNuevoCliente = false;
  nuevoCliente: ClienteModel = new ClienteModel();
  guardandoCliente = false;

  /** The line the operator just touched, for the peripheral confirmation flash. */
  ultimoIsbn: string = null;

  // manual entry, shown when a scan finds nothing in the catalog
  modalRef: BsModalRef;
  manualDesdeScan = false;   // true when the modal was opened by a failed scan (ISBN prefilled)
  manualIsbn = '';
  manualLibro = '';
  manualAutor = '';
  manualPrecio: number = null;
  manualCantidad = 1;

  // Buscar por titulo: para cuando no hay codigo de barras a mano pero el libro esta en el catalogo.
  showBusquedaTitulo = false;
  tituloScan = '';
  buscandoTitulo = false;
  resultadosTitulo: any[] = [];
  busquedaTituloRealizada = false;

  constructor(private vs: VentasService,
              private cs: ClientesServiceService,
              private cuentaProveedorService: CuentaProveedorService,
              private modalService: BsModalService,
              private cdr: ChangeDetectorRef,
              private pedidosService: PedidosService) { }

  ngOnInit(): void {
    // Same source and label shape the pedido screen's ng-select uses.
    this.cs.getClientesPorCualquier('').subscribe(
      (clientes: any) => {
        this.clientes = clientes ?? [];
        this.clientes.forEach(c => c.label = `${c.nombre} - ${c.telefonoMovil}`);
        this.cdr.markForCheck();
      },
      () => {
        // A sale does not need a cliente, so this failing must not stop the till.
        this.clientes = [];
        this.cdr.markForCheck();
      });

    this.cargarPedidosSeniados();

    // ng-select necesita una propiedad plana para bindLabel, igual que en RemitoComponent.
    this.cuentaProveedorService.getCuentasProveedor().subscribe(
      (cuentas: CuentaProveedorModel[]) => {
        this.cuentasProveedor = cuentas.map((c: any) => ({ ...c, descripcion: etiquetaCuentaProveedor(c) }));
        this.cdr.markForCheck();
      },
      () => {
        this.cuentasProveedor = [];
        this.cdr.markForCheck();
      });
  }

  /** Al elegir la cuenta se completa el margen con su default; el operador lo puede cambiar. */
  onCuentaProveedorChange(item: VentaItemModel): void {
    if (!item.cuentaProveedor) {
      item.margenPct = null;
      return;
    }
    const cuenta = this.cuentasProveedor.find(c => c.id === (item.cuentaProveedor as any).id);
    item.margenPct = cuenta ? cuenta.margen : null;
  }

  ngAfterViewInit(): void {
    this.focusScan();
  }

  /**
   * Called on Enter from the scan field. Errors as well as hits end by clearing and refocusing:
   * the worst failure here is the field quietly losing focus mid-stack, because every following
   * scan then types into nothing and is lost with no feedback at all.
   */
  onScan(): void {
    const isbn = this.normalizarIsbn(this.isbnScan);
    if (!isbn) {
      this.resetScan();
      return;
    }
    // Readers can emit a trailing CR that fires Enter twice; without this the same book lands twice.
    if (this.buscando) {
      return;
    }

    const existente = this.venta.buscarPorIsbn(isbn);
    if (existente) {
      // Repeat scan: bump the quantity, no round trip. Scanning a stack has to feel instant.
      existente.cantidad++;
      this.venta.calcularTotal();
      this.destacar(isbn);
      this.resetScan();
      return;
    }

    this.buscando = true;
    this.error = false;
    this.vs.buscarPorIsbn(isbn).subscribe(
      (libro: any) => {
        this.agregarDesdeCatalogo(libro, isbn);
        this.buscando = false;
        this.resetScan();
      },
      (err: any) => {
        this.buscando = false;
        if (err.status === 404) {
          this.abrirManual(isbn);
        } else {
          this.error = true;
          this.errMessage = 'Error al buscar el ISBN. Intente nuevamente.';
        }
        this.resetScan();
      });
  }

  /**
   * Agrega un libro del catalogo al ticket, venga de un scan o de la busqueda por titulo: mismo
   * chequeo de duplicado que un scan repetido (bump de cantidad, no una linea nueva), para que
   * elegir un libro que ya esta en el ticket se comporte igual sea como sea que se lo encontro.
   * isbnFallback es el ISBN tipeado en el scan cuando el catalogo no trae uno (caso raro, pero
   * onScan ya lo manejaba).
   */
  private agregarDesdeCatalogo(libro: any, isbnFallback: string = null): void {
    const isbn = libro.isbn ? this.normalizarIsbn(libro.isbn) : isbnFallback;
    const existente = isbn ? this.venta.buscarPorIsbn(isbn) : null;
    if (existente) {
      existente.cantidad++;
      this.venta.calcularTotal();
      this.destacar(isbn);
      return;
    }
    const item = new VentaItemModel();
    item.isbn = isbn;
    item.libro = libro.descripcion;
    item.autor = libro.autor;
    item.editorial = libro.editorial;
    item.precio = libro.precio ?? 0;
    item.cantidad = 1;
    this.venta.addItem(item);
    this.destacar(item.isbn);
  }

  /** Abre o cierra el panel de busqueda por titulo; la escaneadora sigue andando cuando se cierra. */
  toggleBusquedaTitulo(): void {
    this.showBusquedaTitulo = !this.showBusquedaTitulo;
    this.tituloScan = '';
    this.resultadosTitulo = [];
    this.busquedaTituloRealizada = false;
    if (this.showBusquedaTitulo) {
      setTimeout(() => {
        if (this.tituloInput) {
          this.tituloInput.nativeElement.focus();
        }
      }, 0);
    } else {
      this.resetScan();
    }
    this.cdr.markForCheck();
  }

  /** Para cuando no hay codigo de barras a mano pero el libro esta en el catalogo. */
  buscarPorTitulo(): void {
    const termino = this.tituloScan.trim();
    if (!termino || this.buscandoTitulo) {
      return;
    }
    this.buscandoTitulo = true;
    this.busquedaTituloRealizada = false;
    this.vs.buscarPorTitulo(termino).subscribe(
      (pagina: any) => {
        this.resultadosTitulo = pagina?.content ?? [];
        this.buscandoTitulo = false;
        this.busquedaTituloRealizada = true;
        this.cdr.markForCheck();
      },
      () => {
        this.buscandoTitulo = false;
        this.busquedaTituloRealizada = true;
        this.resultadosTitulo = [];
        this.cdr.markForCheck();
      });
  }

  /** Elegir un resultado lo agrega al ticket y cierra el panel, como si se hubiera escaneado. */
  elegirResultadoTitulo(libro: any): void {
    this.agregarDesdeCatalogo(libro);
    this.showBusquedaTitulo = false;
    this.tituloScan = '';
    this.resultadosTitulo = [];
    this.busquedaTituloRealizada = false;
    this.resetScan();
  }

  /** The catalog is replaced on every import, so a book on the shelf may legitimately be missing. */
  abrirManual(isbn: string): void {
    this.manualDesdeScan = true;
    this.prepararManual(isbn);
  }

  /** Same form, opened proactively from the button for a book known not to be in the catalog. */
  agregarLibroManual(): void {
    this.manualDesdeScan = false;
    this.prepararManual('');
  }

  private prepararManual(isbn: string): void {
    this.manualIsbn = isbn;
    this.manualLibro = '';
    this.manualAutor = '';
    this.manualPrecio = null;
    this.manualCantidad = 1;
    this.modalRef = this.modalService.show(this.manualTemplate);
  }

  confirmarManual(): void {
    if (!this.manualLibro || this.manualPrecio == null || this.manualPrecio < 0 || this.manualCantidad < 1) {
      return;
    }
    const item = new VentaItemModel();
    item.isbn = this.normalizarIsbn(this.manualIsbn);
    item.libro = this.manualLibro;
    item.autor = this.manualAutor ?? '';
    item.editorial = '';
    item.precio = this.manualPrecio;
    item.cantidad = this.manualCantidad;
    this.venta.addItem(item);
    this.destacar(item.isbn);
    this.cerrarManual();
  }

  cerrarManual(): void {
    if (this.modalRef) {
      this.modalRef.hide();
    }
    this.resetScan();
  }

  /**
   * Quick-add, mirroring the pedido screen: the customer is standing at the counter, so sending
   * the operator to the Clientes screen and back would lose the half-scanned ticket.
   */
  toggleNuevoCliente(): void {
    this.showNuevoCliente = !this.showNuevoCliente;
    if (this.showNuevoCliente) {
      this.nuevoCliente = new ClienteModel();
    } else {
      // Panel dismissed: the scanner gets the keyboard back.
      this.resetScan();
    }
    this.cdr.markForCheck();
  }

  guardarNuevoCliente(): void {
    if (!this.nuevoCliente.nombre || !this.nuevoCliente.telefonoMovil || this.guardandoCliente) {
      return;
    }
    this.guardandoCliente = true;
    Swal.fire({
      title: 'Espere',
      text: 'Guardando cliente...',
      icon: 'info',
      allowOutsideClick: false
    });
    Swal.showLoading();

    this.cs.insertCliente(this.nuevoCliente).subscribe(
      (resp: any) => {
        Swal.close();
        const saved: any = resp;
        saved.label = `${saved.nombre} - ${saved.telefonoMovil}`;
        this.clientes = [...this.clientes, saved];
        this.clienteSeleccionado = saved;
        this.showNuevoCliente = false;
        this.guardandoCliente = false;
        // Back to scanning, ticket untouched.
        this.resetScan();
      },
      () => {
        this.guardandoCliente = false;
        Swal.fire({
          title: 'Cliente',
          text: 'Error al guardar el cliente',
          icon: 'error'
        });
        this.cdr.markForCheck();
      });
  }

  removeItem(item: VentaItemModel): void {
    this.venta.removeItem(item);
    this.resetScan();
  }

  private cargarPedidosSeniados(): void {
    this.pedidosService.getSeniasSinRetirar().subscribe(
      (pedidos: PedidoSeniaModel[]) => {
        this.pedidosSeniados = (pedidos ?? []).map(p => ({
          ...p,
          label: `#${p.id} - ${p.cliente} - seña $${p.senia.toLocaleString('es-AR')}${p.libros ? ' - ' + p.libros : ''}`
        }));
        this.cdr.markForCheck();
      },
      () => {
        // Igual que con los clientes: si esto falla, se puede vender igual (sin descontar seña).
        this.pedidosSeniados = [];
        this.cdr.markForCheck();
      });
  }

  /** Con un cliente elegido, solo sus pedidos; sin cliente, todos (se busca por nombre o libro). */
  get pedidosSeniadosDelCliente(): (PedidoSeniaModel & { label: string })[] {
    if (!this.clienteSeleccionado?.id) {
      return this.pedidosSeniados;
    }
    return this.pedidosSeniados.filter(p => p.clienteId === this.clienteSeleccionado.id);
  }

  /**
   * Elegir el pedido que retira: descuenta su seña, carga sus libros si el ticket esta vacio (asi
   * "A cobrar" es el resto del pedido sin volver a escanearlos) y, si no habia cliente, toma el
   * del pedido. Al cambiar o quitar el pedido se sacan los libros que se habian cargado de el.
   */
  elegirPedidoSeniado(pedido: PedidoSeniaModel & { label: string }): void {
    this.itemsDelPedido.forEach(item => {
      if (this.venta.items.includes(item)) {
        this.venta.removeItem(item);
      }
    });
    this.itemsDelPedido = [];
    if (pedido && !this.venta.items.length) {
      (pedido.items ?? []).forEach(i => {
        const item = new VentaItemModel();
        item.isbn = this.normalizarIsbn(i.isbn) || null;
        item.libro = i.libro;
        item.autor = i.autor ?? '';
        item.editorial = i.editorial ?? '';
        item.precio = i.precio ?? 0;
        item.cantidad = i.cantidad || 1;
        this.venta.addItem(item);
        this.itemsDelPedido.push(item);
      });
    }
    this.pedidoSeniado = pedido ?? null;
    this.venta.pedidoId = pedido ? pedido.id : null;
    this.venta.senia = pedido ? pedido.senia : null;
    if (pedido && !this.clienteSeleccionado) {
      this.clienteSeleccionado = this.clientes.find(c => c.id === pedido.clienteId) ?? null;
    }
    this.cdr.markForCheck();
  }

  /** Agrega otro medio de pago; se pueden sumar hasta usar todos los que hay. */
  agregarPago(): void {
    this.venta.otrosPagos.push({ medioPago: null, monto: null });
    this.cdr.markForCheck();
  }

  quitarPago(pago: VentaPagoModel): void {
    this.venta.otrosPagos = this.venta.otrosPagos.filter(p => p !== pago);
    if (!this.venta.otrosPagos.length) {
      this.venta.montoPrincipal = null;
    }
    this.cdr.markForCheck();
  }

  /** Cada medio va una sola vez, asi que no hay mas para agregar que los que existen. */
  get puedeAgregarPago(): boolean {
    return this.venta.otrosPagos.length < this.mediosPago.length - 1;
  }

  /** Si ese medio ya esta elegido en otra fila (propio: la fila que pregunta; null, el principal). */
  medioUsado(medio: string, propio: VentaPagoModel): boolean {
    return (propio !== null && this.venta.medioPago === medio)
      || this.venta.otrosPagos.some(p => p !== propio && p.medioPago === medio);
  }

  /**
   * Lo mismo que valida el servidor: medios distintos, cada uno con su monto, y que sumen exactamente
   * lo que se cobra. La diferencia nunca se completa sola: hay que cargarla. null si esta bien.
   */
  get errorPagoDividido(): string {
    const pagos = this.venta.otrosPagos;
    if (!pagos.length) {
      return null;
    }
    if (pagos.some(p => !p.medioPago)) {
      return 'Elegí el otro medio de pago, o quitalo.';
    }
    const todos = [{ medioPago: this.venta.medioPago, monto: this.venta.montoPrincipal }, ...pagos];
    if (new Set(todos.map(p => p.medioPago)).size < todos.length) {
      return 'Los medios de pago tienen que ser distintos.';
    }
    const sinMonto = todos.find(p => !(Number(p.monto) > 0));
    if (sinMonto) {
      return `Poné cuánto se paga con ${this.etiquetaMedio(sinMonto.medioPago) ?? 'el primer medio'}.`;
    }
    if (this.venta.faltaPagar !== 0) {
      return 'Los medios de pago tienen que sumar lo que se cobra.';
    }
    return null;
  }

  etiquetaMedio(medio: string): string {
    return this.mediosPago.find(m => m.valor === medio)?.etiqueta ?? medio;
  }

  /** Lo mismo que valida el servidor: el descuento no es negativo ni mayor que el ticket. */
  get errorDescuento(): string {
    const d = this.venta.descuento;
    if (d == null || (d as any) === '') {
      return null;
    }
    if (Number(d) < 0) {
      return 'El descuento no puede ser negativo.';
    }
    if (Number(d) > this.venta.subtotal) {
      return 'El descuento no puede ser mayor que la venta.';
    }
    return null;
  }

  /** El servidor rechaza una seña mayor que el ticket; aca se avisa antes de intentar. */
  get seniaSuperaTotal(): boolean {
    return !!this.venta.senia && this.venta.senia > this.venta.total;
  }

  recalcular(): void {
    this.venta.calcularTotal();
    this.cdr.markForCheck();
  }

  finalizar(): void {
    if (!this.venta.items.length || !this.venta.medioPago || this.guardando || this.seniaSuperaTotal
      || this.errorPagoDividido || this.errorDescuento) {
      return;
    }
    this.venta.cliente = this.clienteSeleccionado ?? null;
    this.venta.calcularTotal();
    const desc = Number(this.venta.descuento) || 0;
    const conDescuento = desc > 0
      ? `Subtotal: $${this.venta.subtotal.toLocaleString('es-AR')} - descuento: $${desc.toLocaleString('es-AR')}. `
      : '';

    const texto = this.venta.senia
      ? `Total: $${this.venta.total.toLocaleString('es-AR')} - seña del pedido #${this.venta.pedidoId}: `
        + `$${this.venta.senia.toLocaleString('es-AR')}. A cobrar: $${this.venta.aCobrar.toLocaleString('es-AR')}`
      : `Total: $${this.venta.total.toLocaleString('es-AR')}`;
    const pago = this.venta.otrosPagos.length
      ? '. ' + [{ medioPago: this.venta.medioPago, monto: this.venta.montoPrincipal }, ...this.venta.otrosPagos]
        .map(p => `${this.etiquetaMedio(p.medioPago)}: $${Number(p.monto).toLocaleString('es-AR')}`).join(' + ')
      : '';
    Swal.fire({
      title: 'Confirmar venta',
      text: conDescuento + texto + pago,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Registrar',
      cancelButtonText: 'Cancelar'
    }).then(result => {
      if (!result.isConfirmed) {
        this.focusScan();
        return;
      }
      this.guardando = true;
      this.cdr.markForCheck();
      this.vs.crearVenta(this.venta).subscribe(
        (guardada: any) => {
          this.guardando = false;
          // Show the server's total, not ours: if they ever disagree, the server is right.
          const cobrado = (guardada.total as number) - (guardada.senia || 0);
          Swal.fire({
            title: 'Venta registrada',
            text: `Venta #${guardada.id} - Total: $${(guardada.total as number).toLocaleString('es-AR')}`
              + (guardada.senia ? ` - Cobrado: $${cobrado.toLocaleString('es-AR')}` : ''),
            icon: 'success'
          });
          if (guardada.pedidoId) {
            // Ya retirado: que no se pueda volver a elegir.
            this.pedidosSeniados = this.pedidosSeniados.filter(p => p.id !== guardada.pedidoId);
          }
          this.nuevaVenta();
        },
        (err: any) => {
          this.guardando = false;
          // Keep the ticket: a half-scanned stack must never be lost to a network blip.
          Swal.fire({
            title: 'No se pudo registrar',
            text: err?.error?.message ?? 'Error al registrar la venta. La venta sigue cargada.',
            icon: 'error'
          });
          this.cdr.markForCheck();
        });
    });
  }

  nuevaVenta(): void {
    this.venta = new VentaModel();
    this.clienteSeleccionado = null;
    this.pedidoSeniado = null;
    this.itemsDelPedido = [];
    this.error = false;
    this.resetScan();
  }

  private destacar(isbn: string): void {
    this.ultimoIsbn = isbn;
  }

  private normalizarIsbn(valor: string): string {
    return (valor || '').replace(/[^0-9Xx]/g, '').trim();
  }

  private resetScan(): void {
    this.isbnScan = '';
    this.focusScan();
    this.cdr.markForCheck();
  }

  private focusScan(): void {
    setTimeout(() => {
      if (this.isbnInput) {
        this.isbnInput.nativeElement.focus();
      }
    }, 0);
  }
}
