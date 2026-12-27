import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getShippingMode,
  getShippingProvider,
  isManualShippingMode,
  isMockShiprocketMode,
  MockShiprocketProvider,
} from '../apps/admin/src/lib/shipping/shiprocket';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('Shipping mode & inactive Shiprocket adapter', () => {
  it('defaults to manual local delivery mode with mock/Shiprocket UI inactive', () => {
    vi.stubEnv('SHIPPING_MODE', '');
    expect(getShippingMode()).toBe('manual');
    expect(isManualShippingMode()).toBe(true);
    expect(isMockShiprocketMode()).toBe(false);
  });

  it('activates clearly labelled mock Shiprocket adapter only when SHIPPING_MODE=shiprocket', () => {
    vi.stubEnv('SHIPPING_MODE', 'shiprocket');
    vi.stubEnv('SHIPROCKET_MODE', 'mock');
    expect(isManualShippingMode()).toBe(false);
    expect(isMockShiprocketMode()).toBe(true);
    const resolved = getShippingProvider();
    expect(resolved.isMock).toBe(true);
  });

  it('creates simulated AWB & tracking events with clear MOCK labels', async () => {
    const provider = new MockShiprocketProvider();
    const res = await provider.createShipmentAndAwb({
      orderNumber: 'ALC-20261221-AB12CD',
      orderDateIso: '2026-12-21T10:00:00Z',
      customerName: 'Test Customer',
      customerPhone: '9876543210',
      addressLine1: '12 Main Road',
      city: 'Locality',
      state: 'Delhi',
      pincode: '110001',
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
