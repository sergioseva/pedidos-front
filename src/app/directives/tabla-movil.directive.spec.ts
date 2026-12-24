import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TablaMovilDirective } from './tabla-movil.directive';

@Component({
  template: `
    <table class="table" id="ancha">
      <thead><tr>
        <th><input type="checkbox"></th><th style="cursor: pointer;">Fecha</th><th>Libro</th><th>Precio</th><th></th>
      </tr></thead>
      <tbody>
        <tr *ngFor="let l of libros">
          <td><input type="checkbox"></td><td>01/12</td><td>{{ l }}</td><td>10</td><td><button>x</button></td>
        </tr>
        <tr class="junta"><td colspan="3">Total</td><td>20</td><td></td></tr>
      </tbody>
    </table>
    <table class="table" id="angosta">
      <thead><tr><th>Cuenta</th><th>Total</th></tr></thead>
      <tbody><tr><td>Efectivo</td><td>1</td></tr></tbody>
    </table>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
class PantallaComponent {
  libros = ['Rayuela'];
}

describe('TablaMovilDirective', () => {
  let fixture: ComponentFixture<PantallaComponent>;
  const buscar = (s: string) => fixture.nativeElement.querySelector(s) as HTMLElement;
  const rotulos = (fila: string) => Array.from(buscar(fila).children).map(c => c.getAttribute('data-label'));

  beforeEach(() => {
    TestBed.configureTestingModule({ declarations: [PantallaComponent, TablaMovilDirective] });
    fixture = TestBed.createComponent(PantallaComponent);
    fixture.detectChanges();
  });

  it('le pone a cada celda el nombre de su columna', () => {
    expect(rotulos('#ancha tbody tr')).toEqual([null, 'Fecha', 'Libro', 'Precio', null]);
  });

  it('usa el libro como titulo de la tarjeta, no la primera columna', () => {
    expect(buscar('#ancha .celda-principal').textContent).toBe('Rayuela');
  });

  it('respeta las celdas que ocupan varias columnas', () => {
    expect(rotulos('#ancha tr.junta')).toEqual([null, 'Precio', null]);
  });

  it('marca lo que se sigue usando del encabezado', () => {
    expect(buscar('#ancha .th-ordena').textContent).toBe('Fecha');
    expect(buscar('#ancha .th-tilda')).not.toBeNull();
    expect(buscar('#ancha .celda-tilde')).not.toBeNull();
  });

  it('una tabla de pocas columnas queda como tabla', () => {
    expect(buscar('#angosta').classList).not.toContain('tabla-tarjetas');
    expect(rotulos('#angosta tbody tr')).toEqual([null, null]);
  });

  it('prepara tambien las filas que llegan despues', async () => {
    fixture.componentInstance.libros = ['Rayuela', 'Ficciones'];
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    await new Promise(r => setTimeout(r));
    expect(rotulos('#ancha tbody tr:nth-child(2)')).toEqual([null, 'Fecha', 'Libro', 'Precio', null]);
  });
});
