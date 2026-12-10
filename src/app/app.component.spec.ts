import { TestBed, waitForAsync } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { AppComponent } from './app.component';
import { AuthService } from './services/auth.service';
import { mockAuthService } from './testing/test-helpers';

describe('AppComponent', () => {
  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [AppComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [{ provide: AuthService, useValue: mockAuthService() }]
    }).compileComponents();
  }));

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.debugElement.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should have as title libreria', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.debugElement.componentInstance;
    expect(app.title).toEqual('libreria');
  });

  /** En el login no hay sesion: el menu lateral no se muestra y la pantalla va entera. */
  it('shows the side menu only with a session', () => {
    const auth = TestBed.inject(AuthService) as any;
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-navbar')).toBeNull();

    auth.loggedIn.next(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-navbar')).not.toBeNull();
  });
});
