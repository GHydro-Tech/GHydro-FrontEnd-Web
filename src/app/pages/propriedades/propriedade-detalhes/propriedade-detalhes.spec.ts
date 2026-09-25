import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PropriedadeDetalhes } from './propriedade-detalhes';

describe('PropriedadeDetalhes', () => {
  let component: PropriedadeDetalhes;
  let fixture: ComponentFixture<PropriedadeDetalhes>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PropriedadeDetalhes],
    }).compileComponents();

    fixture = TestBed.createComponent(PropriedadeDetalhes);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
