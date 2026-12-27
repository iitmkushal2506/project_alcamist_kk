import type {
  ShipmentCreateInput,
  ShipmentResult,
  ShippingProvider,
  TrackingSyncEvent,
} from '@alcamist/shared';

export type ShippingMode = 'manual' | 'shiprocket';

/**
 * Defaults to 'manual' local delivery. Shiprocket code remains present but
 * inactive unless SHIPPING_MODE=shiprocket is explicitly set.
 */
export function getShippingMode(): ShippingMode {
  return (process.env.SHIPPING_MODE ?? 'manual').trim().toLowerCase() === 'shiprocket'
    ? 'shiprocket'
    : 'manual';
}

export function isManualShippingMode(): boolean {
  return getShippingMode() === 'manual';
}

export function isMockShiprocketMode(): boolean {
  if (isManualShippingMode()) return false;
  const mode = (process.env.SHIPROCKET_MODE ?? 'mock').trim().toLowerCase();
  if (mode === 'mock') return true;
  return !(
    process.env.SHIPROCKET_EMAIL &&
    process.env.SHIPROCKET_PASSWORD &&
    process.env.SHIPROCKET_PICKUP_LOCATION
  );
}

/**
 * Clearly labelled Mock Shiprocket adapter for development/staging when
 * Shiprocket credentials are not ready yet.
 */
export class MockShiprocketProvider implements ShippingProvider {
  readonly name = 'shiprocket' as const;
  readonly isMock = true as const;

  async createShipmentAndAwb(input: ShipmentCreateInput): Promise<ShipmentResult> {
    const suffix = input.orderNumber.replace(/[^A-Z0-9]/g, '').slice(-8);
    return {
      providerOrderId: `MOCK-SR-ORD-${suffix}`,
      shipmentId: `MOCK-SR-SHP-${suffix}`,
      awbCode: `MOCK-AWB-${suffix}`,
      courierName: 'Mock Express Surface (SIMULATED)',
      labelUrl: null,
    };
  }

  async fetchTracking(awbCode: string): Promise<TrackingSyncEvent[]> {
    const now = Date.now();
    return [
      {
        eventKey: `mock-sync:${awbCode}:picked-up`,
        checkpoint: 'PICKED UP',
        location: 'Mumbai Warehouse (Mock)',
        message: '[MOCK] Shipment picked up by simulated courier.',
        occurredAtIso: new Date(now - 1000 * 60 * 60 * 12).toISOString(),
      },
      {
        eventKey: `mock-sync:${awbCode}:in-transit`,
        checkpoint: 'IN TRANSIT',
        location: 'Pune Sort Hub (Mock)',
        message: '[MOCK] Parcel in transit through simulated hub.',
        occurredAtIso: new Date(now - 1000 * 60 * 60 * 2).toISOString(),
      },
    ];
  }
}

/**
 * Real Shiprocket REST API adapter (official endpoints).
 * Enable by setting SHIPROCKET_MODE=live plus SHIPROCKET_EMAIL, SHIPROCKET_PASSWORD,
 * and SHIPROCKET_PICKUP_LOCATION in apps/admin/.env.local.
 */
export class ShiprocketProvider implements ShippingProvider {
  readonly name = 'shiprocket' as const;
  readonly isMock = false as const;

  constructor(
    private readonly email: string,
    private readonly password: string,
    private readonly pickupLocation: string,
  ) {}

  private async authenticate(): Promise<string> {
    const res = await fetch('https://apiv2.shiprocket.in/v1/external/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: this.email, password: this.password }),
    });
    if (!res.ok) {
      throw new Error(`Shiprocket auth failed (${res.status})`);
    }
    const data = (await res.json()) as { token?: string };
    if (!data.token) throw new Error('Shiprocket auth response missing token');
    return data.token;
  }

  async createShipmentAndAwb(input: ShipmentCreateInput): Promise<ShipmentResult> {
    const token = await this.authenticate();
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };

    const createOrderRes = await fetch(
      'https://apiv2.shiprocket.in/v1/external/orders/create/adhoc',
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          order_id: input.orderNumber,
          order_date: input.orderDateIso.slice(0, 10),
          pickup_location: this.pickupLocation,
          billing_customer_name: input.customerName,
          billing_last_name: '',
          billing_address: input.addressLine1,
          billing_address_2: input.addressLine2 ?? '',
          billing_city: input.city,
          billing_pincode: input.pincode,
          billing_state: input.state,
          billing_country: 'India',
          billing_phone: input.customerPhone,
          shipping_is_billing: true,
          order_items: input.items.map((item) => ({
            name: item.name,
            sku: item.sku,
            units: item.units,
            selling_price: item.sellingPriceRupees,
          })),
          payment_method: 'Prepaid',
          sub_total: Number((input.subtotalPaise / 100).toFixed(2)),
          length: input.lengthCm,
          breadth: input.breadthCm,
          height: input.heightCm,
          weight: input.weightKg,
        }),
      },
    );

    if (!createOrderRes.ok) {
      throw new Error(`Shiprocket order creation failed (${createOrderRes.status})`);
    }

    const created = (await createOrderRes.json()) as {
      order_id?: number | string;
      shipment_id?: number | string;
    };
    const shipmentId = String(created.shipment_id ?? '');
    if (!shipmentId) throw new Error('Shiprocket order response missing shipment_id');

    const awbRes = await fetch('https://apiv2.shiprocket.in/v1/external/courier/assign/awb', {
      method: 'POST',
      headers,
      body: JSON.stringify({ shipment_id: shipmentId }),
    });
    if (!awbRes.ok) {
      throw new Error(`Shiprocket AWB assignment failed (${awbRes.status})`);
    }
    const awbJson = (await awbRes.json()) as {
      response?: { data?: { awb_code?: string; courier_name?: string } };
    };
    const awbCode = awbJson.response?.data?.awb_code ?? '';
    const courierName = awbJson.response?.data?.courier_name ?? 'Shiprocket Courier';

    let labelUrl: string | null = null;
    const labelRes = await fetch('https://apiv2.shiprocket.in/v1/external/courier/generate/label', {
      method: 'POST',
      headers,
      body: JSON.stringify({ shipment_id: [shipmentId] }),
    });
    if (labelRes.ok) {
      const labelJson = (await labelRes.json()) as { label_url?: string };
      labelUrl = labelJson.label_url ?? null;
    }

    return {
      providerOrderId: String(created.order_id ?? ''),
      shipmentId,
      awbCode,
      courierName,
      labelUrl,
    };
  }

  async fetchTracking(awbCode: string): Promise<TrackingSyncEvent[]> {
    const token = await this.authenticate();
    const res = await fetch(
      `https://apiv2.shiprocket.in/v1/external/courier/track/awb/${encodeURIComponent(awbCode)}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!res.ok) {
      throw new Error(`Shiprocket tracking fetch failed (${res.status})`);
    }
    const json = (await res.json()) as {
      tracking_data?: {
        shipment_track_activities?: Array<{
          date?: string;
          activity?: string;
          location?: string;
        }>;
      };
    };

    const activities = json.tracking_data?.shipment_track_activities ?? [];
    return activities.map((act, idx) => {
      const checkpoint = (act.activity ?? 'IN TRANSIT').trim();
      const occurredAtIso =
        act.date && !Number.isNaN(Date.parse(act.date))
          ? new Date(act.date).toISOString()
          : new Date().toISOString();
      return {
        eventKey: `sr:${awbCode}:${occurredAtIso}:${idx}`,
        checkpoint,
        location: act.location ?? null,
        message: checkpoint,
        occurredAtIso,
      };
    });
  }
}

export function getShippingProvider(): { provider: ShippingProvider; isMock: boolean } {
  if (isMockShiprocketMode()) {
    return { provider: new MockShiprocketProvider(), isMock: true };
  }
  return {
    provider: new ShiprocketProvider(
      process.env.SHIPROCKET_EMAIL!,
      process.env.SHIPROCKET_PASSWORD!,
      process.env.SHIPROCKET_PICKUP_LOCATION!,
    ),
    isMock: false,
  };
}
