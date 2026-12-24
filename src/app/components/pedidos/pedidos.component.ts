import { AfterViewInit, Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef, TemplateRef, ViewChild } from '@angular/core';
import { PedidosService } from 'src/app/providers/pedidos.service';

import { DatePipe } from '@angular/common';
import { PedidoModel } from '../../models/pedido.model';
import { PrintPedidoService } from 'src/app/providers/print-pedido.service';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { etiquetaMedioPago } from '../../models/medio-pago.model';
import { UrlEstadoService } from '../../services/url-estado.service';

const PRESETS = [0, 1, 7, 30, 365];

@Component({
  selector: 'app-pedidos',
  templateUrl: './pedidos.component.html',
  styleUrls: ['./pedidos.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false
})
export class PedidosComponent implements OnInit, AfterViewInit {

  @ViewChild('pedidoModal') pedidoModal: TemplateRef<any>;

  /** Lo buscado, para el link. */
  termino = '';
  /** El pedido abierto en el detalle, para el link (?pedido=N). */
  pedidoAbierto: number = null;
  /** El pedido que pidio abrir el link: se abre cuando la vista ya tiene el dialogo. */
  private pedidoDelLink: number = null;

  pedidos: any[];
  filteredPedidos: any[] = [];
  /** Which date preset is applied, so the pill shows as selected. */
  filtroActivo: number = null;
  fromDate: string = this.datePipe.transform(new Date(), 'yyyy-MM-dd');
  toDate: string = this.datePipe.transform(new Date(), 'yyyy-MM-dd');
  loading: boolean = false;
  error: boolean = false;
  errMessage: string;
  searchPerformed: boolean = false;

  sortColumn = '';
  sortDirection: 'asc' | 'desc' | '' = '';

  modalRef: BsModalRef;
  pedidoDetalle: any = null;
  loadingPedido = false;

  constructor(public printService: PrintPedidoService, private ps: PedidosService, private datePipe: DatePipe,
              private cdr: ChangeDetectorRef, private modalService: BsModalService,
              private urlEstado: UrlEstadoService) { }

  /**
   * Un link copiado de esta pantalla trae las fechas, lo buscado y el pedido abierto. Las fechas
   * van siempre explicitas, asi un "Hoy" abierto otro dia muestra lo mismo que se vio.
   */
  ngOnInit() {
    const p = this.urlEstado.leer();
    this.pedidoDelLink = Number(p['pedido']) || null;
    if (p['desde'] || p['hasta']) {
      this.fromDate = p['desde'] || p['hasta'];
      this.toDate = p['hasta'] || p['desde'];
      const dias = Number(p['rango']);
      const rango = PRESETS.includes(dias) && p['rango'] !== '' ? this.rangoDe(dias) : null;
      this.filtroActivo = rango && rango.desde === this.fromDate && rango.hasta === this.toDate ? dias : null;
      this.buscarTermino(p['q'] || '');
      return;
    }
    this.dateFilter(0);
  }

  ngAfterViewInit() {
    if (this.pedidoDelLink) {
      const id = this.pedidoDelLink;
      this.pedidoDelLink = null;
      // Fuera del ciclo de deteccion en curso: abrir un dialogo aca lo cambia.
      setTimeout(() => this.verPedido(id, this.pedidoModal));
    }
  }

  private paraUrl() {
    return {
      desde: this.fromDate,
      hasta: this.toDate,
      rango: this.filtroActivo == null ? null : String(this.filtroActivo),
      q: this.termino ? this.termino.trim() : null,
      pedido: this.pedidoAbierto
    };
  }

  imprimir(pedido: PedidoModel) {
    this.printService.imprimirPedido(pedido.id);
  }


  buscarTermino(termino:string){
    this.termino = termino || '';
    this.urlEstado.escribir(this.paraUrl());
    this.loading = true;
    this.pedidos = new Array();
    console.log(this.loading);
    this.ps.buscarPedidos(termino,
                          this.datePipe.transform( this.fromDate, 'yyyy-MM-dd'),
                          this.datePipe.transform( this.toDate, 'yyyy-MM-dd') )
      .subscribe( (data: any) => {
      console.log(data);
      this.pedidos = data;
      this.applySort();
      this.loading = false;
      this.error = false;
      this.searchPerformed = true;
      this.cdr.markForCheck();
    },
    (err) => {
      this.loading = false;
      this.error = true;
      this.errMessage = (err.error && err.error.message) || 'Error al buscar pedidos';
      this.cdr.markForCheck();
    });
  }

  toggleSort(column: string) {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : this.sortDirection === 'desc' ? '' : 'asc';
      if (this.sortDirection === '') {
        this.sortColumn = '';
      }
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    this.applySort();
    this.cdr.markForCheck();
  }

  applySort() {
    if (!this.pedidos) {
      this.filteredPedidos = [];
      return;
    }
    const result = this.pedidos.slice();
    if (this.sortColumn && this.sortDirection) {
      result.sort((a, b) => {
        const valA = this.getNestedValue(a, this.sortColumn) ?? '';
        const valB = this.getNestedValue(b, this.sortColumn) ?? '';
        let comparison = 0;
        if (typeof valA === 'number' && typeof valB === 'number') {
          comparison = valA - valB;
        } else {
          comparison = String(valA).localeCompare(String(valB));
        }
        return this.sortDirection === 'desc' ? -comparison : comparison;
      });
    }
    this.filteredPedidos = result;
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((o, k) => o?.[k], obj);
  }

  verPedido(pedidoId: number, template: TemplateRef<any>) {
    this.pedidoDetalle = null;
    this.loadingPedido = true;
    this.modalRef = this.modalService.show(template, { class: 'modal-lg' });
    this.pedidoAbierto = pedidoId;
    this.urlEstado.abrirDetalle(this.paraUrl(), 'pedido');
    // Cerrado como sea (boton, fondo, Esc), el link deja de apuntar al pedido.
    this.modalRef?.onHidden?.subscribe(() => {
      this.pedidoAbierto = null;
      this.urlEstado.cerrarDetalle(this.paraUrl(), 'pedido');
    });
    this.ps.getPedidoProjection(pedidoId).subscribe((data: any) => {
      this.pedidoDetalle = data;
      this.pedidoDetalle.groupedItems = this.groupItems(data.pedidoItems);
      this.loadingPedido = false;
      this.cdr.markForCheck();
    });
  }

  closeModal() {
    if (this.modalRef) {
      this.modalRef.hide();
    }
  }

  groupItems(items: any[]): any[] {
    const groups = new Map<string, any>();
    for (const pi of items) {
      const key = `${pi.libro}||${pi.autor}||${pi.editorial}||${pi.precio}`;
      if (groups.has(key)) {
        groups.get(key).cantidad += pi.cantidad;
      } else {
        groups.set(key, { ...pi, cantidad: pi.cantidad });
      }
    }
    return Array.from(groups.values());
  }

  dateFilter(days:number){
    this.filtroActivo = days;
    const rango = this.rangoDe(days);
    this.fromDate = rango.desde;
    this.toDate = rango.hasta;
    this.buscarTermino('');
  }

  /** Hasta es manana: asi lo pedia siempre esta pantalla para alcanzar los pedidos de hoy. */
  private rangoDe(days: number): { desde: string, hasta: string } {
    const past = new Date();
    const today = new Date();
    past.setDate(past.getDate() - days);
    today.setDate(today.getDate() + 1);
    return {
      desde: this.datePipe.transform(past, 'yyyy-MM-dd'),
      hasta: this.datePipe.transform(today, 'yyyy-MM-dd')
    };
  }

  etiquetaMedio(medioPago: string): string {
    return etiquetaMedioPago(medioPago);
  }
}
