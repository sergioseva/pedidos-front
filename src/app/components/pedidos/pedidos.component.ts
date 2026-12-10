import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef, TemplateRef } from '@angular/core';
import { PedidosService } from 'src/app/providers/pedidos.service';

import { DatePipe } from '@angular/common';
import { PedidoModel } from '../../models/pedido.model';
import { PrintPedidoService } from 'src/app/providers/print-pedido.service';
import { BsModalService, BsModalRef } from 'ngx-bootstrap/modal';
import { etiquetaMedioPago } from '../../models/medio-pago.model';

@Component({
  selector: 'app-pedidos',
  templateUrl: './pedidos.component.html',
  styleUrls: ['./pedidos.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false
})
export class PedidosComponent implements OnInit {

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

  constructor(public printService: PrintPedidoService, private ps: PedidosService, private datePipe: DatePipe, private cdr: ChangeDetectorRef, private modalService: BsModalService) { }

  ngOnInit() {
      this.dateFilter(0);
      this.buscarTermino('');
  }

  imprimir(pedido: PedidoModel) {
    this.printService.imprimirPedido(pedido.id);
  }


  buscarTermino(termino:string){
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
    let past = new Date();
    let today = new Date();
    past.setDate(past.getDate()-days);
    today.setDate(today.getDate() + 1);
    this.fromDate = this.datePipe.transform(past, 'yyyy-MM-dd');
    this.toDate = this.datePipe.transform(today, 'yyyy-MM-dd');
    this.buscarTermino('');
  }

  etiquetaMedio(medioPago: string): string {
    return etiquetaMedioPago(medioPago);
  }
}
