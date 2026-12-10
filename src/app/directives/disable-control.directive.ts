import { Directive, DoCheck, Input } from '@angular/core';
import { NgControl } from '@angular/forms';

/**
 * Habilita o deshabilita un control de un formulario reactivo segun una condicion.
 *
 * El input puede llegar antes de que formControlName haya creado el control (pasa al abrir
 * "Finalizar pedido"): aplicarlo en ese momento tiraba "Cannot read properties of undefined". Por
 * eso solo se guarda la condicion y se aplica en ngDoCheck, cuando el control ya existe y solo si
 * su estado no coincide.
 */
@Directive({
  selector: '[disableControl]',
  standalone: false
})
export class DisableControlDirective implements DoCheck {

  private deshabilitar = false;

  @Input() set disableControl(condition: boolean) {
    this.deshabilitar = !!condition;
    this.aplicar();
  }

  constructor(private ngControl: NgControl) {
  }

  ngDoCheck() {
    this.aplicar();
  }

  private aplicar() {
    const control = this.ngControl.control;
    if (!control || control.disabled === this.deshabilitar) {
      return;
    }
    if (this.deshabilitar) {
      control.disable();
    } else {
      control.enable();
    }
  }
}
