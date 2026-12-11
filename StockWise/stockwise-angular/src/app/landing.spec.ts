import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Landing } from './landing';

describe('Landing', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Landing],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('introduces StockWise and links demo entry points to login', () => {
    const fixture = TestBed.createComponent(Landing);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('h1')?.textContent).toContain('Know what you have.');
    expect(page.querySelector('#features h2')?.textContent).toContain('One thoughtful view.');

    const loginLinks = page.querySelectorAll<HTMLAnchorElement>('a[routerLink="/login"]');
    expect(loginLinks.length).toBeGreaterThan(1);
    expect(Array.from(loginLinks).every((link) => link.getAttribute('href') === '/login')).toBe(
      true,
    );
    expect(page.querySelector('img[src="/stockwise-logo.svg"]')).not.toBeNull();
  });

  it('keeps existing inventory hash links pointed at their dashboard section', () => {
    const originalUrl = window.location.href;
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    window.history.replaceState(null, '', `${window.location.pathname}#products`);

    const fixture = TestBed.createComponent(Landing);
    fixture.detectChanges();

    expect(navigate).toHaveBeenCalledWith('/dashboard.html#products');

    fixture.destroy();
    window.history.replaceState(null, '', originalUrl);
  });
});
