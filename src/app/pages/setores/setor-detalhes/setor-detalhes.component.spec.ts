import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SetorDetalhesComponent } from './setor-detalhes.component';

describe('SetorDetalhesComponent', () => {
  let component: SetorDetalhesComponent;
  let fixture: ComponentFixture<SetorDetalhesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SetorDetalhesComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SetorDetalhesComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
