export interface ShipmentCreateInput {
  orderNumber: string;
  orderDateIso: string;
  customerName: string;
  customerPhone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  subtotalPaise: number;
  weightKg: number;
  lengthCm: number;
  breadthCm: number;
  heightCm: number;
  items: Array<{
    name: string;
    sku: string;
    units: number;
    sellingPriceRupees: number;
  }>;
}

export interface ShipmentResult {
  providerOrderId: string;
  shipmentId: string;
  awbCode: string;
  courierName: string;
  labelUrl: string | null;
}

export interface TrackingSyncEvent {
  eventKey: string;
  checkpoint: string;
  location: string | null;
  message: string;
  occurredAtIso: string;
}

/**
 * Shipping provider abstraction used exclusively by apps/admin.
 */
export interface ShippingProvider {
  readonly name: 'shiprocket';
  createShipmentAndAwb(input: ShipmentCreateInput): Promise<ShipmentResult>;
  fetchTracking(awbCode: string): Promise<TrackingSyncEvent[]>;
}
