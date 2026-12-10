import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DatePipe, registerLocaleData } from '@angular/common';
import localeEsAr from '@angular/common/locales/es-AR';
import { FormsModule } from '@angular/forms';
import { of } from 'rxjs';
import { CierreCajaComponent } from './cierre-caja.component';
import { CierreCajaService } from '../../providers/cierre-caja.service';

registerLocaleData(localeEsAr, 'es-AR');

function cierre(cierreBase: string | null) {
  const conSaldo = cierreBase !== null;
  return {
    mes: '2025-12', efectivo: null, banco: null, mercadopago: null, dolares: null, observaciones: null,
    guardado: false, cierreBase, sinCuenta: 0, totalContado: 0, diferencia: null,
    saldoTeorico: conSaldo ? 3200 : null,
    cuentas: [
      { cuenta: 'EFECTIVO', saldoInicial: conSaldo ? 1000 : null, movimientos: 500, saldoFinal: conSaldo ? 1500 : null },
      { cuenta: 'BANCO', saldoInicial: conSaldo ? 2000 : null, movimientos: -300, saldoFinal: conSaldo ? 1700 : null },
      { cuenta: 'MERCADOPAGO', saldoInicial: conSaldo ? 0 : null, movimientos: 0, saldoFinal: conSaldo ? 0 : null }
    ]
  };
}

describe('CierreCajaComponent', () => {
  let component: CierreCajaComponent;
  let fixture: ComponentFixture<CierreCajaComponent>;
  let service: any;

  function crear(respuesta: any) {
    service = {
      getCierreCaja: jasmine.createSpy('getCierreCaja').and.returnValue(of(respuesta)),
      guardarCierreCaja: jasmine.createSpy('guardarCierreCaja')
    };
    TestBed.configureTestingModule({
      declarations: [CierreCajaComponent],
      imports: [FormsModule],
      providers: [DatePipe, { provide: CierreCajaService, useValue: service }]
    });
    fixture = TestBed.createComponent(CierreCajaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('compara cada cuenta contra lo que deberia haber, en vivo', () => {
    crear(cierre('2025-11'));
    expect(component.haySaldo).toBeTrue();
    component.efectivo = 1500;
    component.banco = 1600;
    component.mercadopago = 0;
    expect(component.diferenciaDe(component.cierre.cuentas[0])).toBe(0);
    expect(component.diferenciaDe(component.cierre.cuentas[1])).toBe(-100);
    expect(component.etiquetaDiferencia(-100)).toContain('Falta');
    expect(component.etiquetaDiferencia(0)).toBe('Cuadra');
    expect(component.diferencia).toBe(-100);
  });

  it('los dolares no entran en el total contado ni en la diferencia', () => {
    crear(cierre('2025-11'));
    component.efectivo = 1500;
    component.banco = 1700;
    component.mercadopago = 0;
    component.dolares = 99999;
    expect(component.totalContado).toBe(3200);
    expect(component.diferencia).toBe(0);
  });

  it('una cuenta sin contar no muestra diferencia, y el total espera a las tres', () => {
    crear(cierre('2025-11'));
    expect(component.diferenciaDe(component.cierre.cuentas[0])).toBeNull();
    expect(component.diferencia).toBeNull();
    component.efectivo = 1500;
    expect(component.diferencia).toBeNull();
    component.banco = 1700;
    component.mercadopago = 0;
    expect(component.diferencia).toBe(0);
  });

  it('sin cierre anterior avisa y no dice que falta ni que sobra', () => {
    crear(cierre(null));
    component.efectivo = 1000000;
    fixture.detectChanges();
    expect(component.haySaldo).toBeFalse();
    expect(component.diferencia).toBeNull();
    expect(component.diferenciaDe(component.cierre.cuentas[0])).toBeNull();
    const texto = fixture.nativeElement.textContent;
    expect(texto).toContain('No hay ningún cierre guardado');
    expect(texto).not.toContain('Sobra');
  });
});
