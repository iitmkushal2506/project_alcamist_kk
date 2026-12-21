import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getShippingProvider,
  isMockShiprocketMode,
  MockShiprocketProvider,
} from '../apps/admin/src/lib/shipping/shiprocket';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('Mock Shiprocket shipping adapter', () => {
  it('defaults to clearly labelled mock mode when Shiprocket is not ready', () => {
    vi.stubEnv('SHIPROCKET_MODE', 'mock');
    expect(isMockShiprocketMode()).toBe(true);
    const resolved = getShippingProvider();
    expect(resolved.isMock).toBe(true);
  });

  it('creates simulated AWB & tracking events with clear MOCK labels', async () => {
    const provider = new MockShiprocketProvider();
    const res = await provider.createShipmentAndAwb({
      orderNumber: 'ALC-20261221-AB12CD',
      orderDateIso: '2026-12-21T10:00:00Z',
      customerName: 'Aarav Sharma',
      customerPhone: '9876543210',
      addressLine1: '12 MG Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560001',
      subtotalPaise: 54900,
      weightKg: 0.35,
      lengthCm: 15,
      breadthCm: 10,
      heightCm: 8,
      items: [{ name: 'Alum Body Deo Bar', sku: 'ALC-BAR-PK3-300', units: 1, sellingPriceRupees: 549 }],
    });

    expect(res.awbCode).toMatch(/^MOCK-AWB-/);
    expect(res.courierName).toContain('SIMULATED');

    const events = await provider.fetchTracking(res.awbCode);
    expect(events.length).toBeGreaterThanOrEqual(2);
    expect(events[0]?.message).toContain('[MOCK]');
  });
});
