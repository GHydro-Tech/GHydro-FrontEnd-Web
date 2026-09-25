import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GerenciarSetores } from './gerenciar-setores';

describe('GerenciarSetores', () => {
  let component: GerenciarSetores;
  let fixture: ComponentFixture<GerenciarSetores>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GerenciarSetores],
    }).compileComponents();

    fixture = TestBed.createComponent(GerenciarSetores);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
