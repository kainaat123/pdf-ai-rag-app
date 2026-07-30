import { TestBed } from '@angular/core/testing';

import { PdfAi } from './pdf-ai';

describe('PdfAi', () => {
  let service: PdfAi;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PdfAi);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
