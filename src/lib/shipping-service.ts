import clientPromise from '@/lib/mongodb';
import {
  DEFAULT_SHIPPING_SETTINGS,
  DEFAULT_SHIPPING_ZONES,
} from '@/lib/shipping-zones';
import type {
  DeliveryMethod,
  PopulatedCartItem,
  PublicShippingSummary,
  PublicShippingZoneSummary,
  ShippingQuote,
  ShippingSettings,
  ShippingZoneConfig,
} from '@/lib/types';
import { formatPrice } from '@/lib/utils';

const getDb = async () => {
  const client = await clientPromise;
  return client.db('ajal-de-raiz');
};

export function normalizeArgentinePostalCode(raw: string | undefined | null): number | null {
  if (!raw) return null;
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  const match = cleaned.match(/^[A-Z]?(\d{4})[A-Z]{0,3}$/);
  if (!match) return null;
  const cp = parseInt(match[1], 10);
  if (isNaN(cp) || cp < 1000 || cp > 9431) return null;
  return cp;
}

const zoneFromDoc = (doc: any): ShippingZoneConfig => ({
  id: doc._id.toString(),
  zoneNumber: doc.zoneNumber,
  name: doc.name,
  description: doc.description || '',
  pricingMode: doc.pricingMode || 'fixed',
  basePrice: typeof doc.basePrice === 'number' ? doc.basePrice : 0,
  pricePerKg: typeof doc.pricePerKg === 'number' ? doc.pricePerKg : 0,
  minWeightKg: typeof doc.minWeightKg === 'number' ? doc.minWeightKg : 0,
  maxWeightKg: typeof doc.maxWeightKg === 'number' ? doc.maxWeightKg : null,
  extraKgPrice: typeof doc.extraKgPrice === 'number' ? doc.extraKgPrice : null,
  overweightPolicy: doc.overweightPolicy || 'block_manual',
  maxPackageLengthCm: typeof doc.maxPackageLengthCm === 'number' ? doc.maxPackageLengthCm : null,
  maxPackageWidthCm: typeof doc.maxPackageWidthCm === 'number' ? doc.maxPackageWidthCm : null,
  maxPackageHeightCm: typeof doc.maxPackageHeightCm === 'number' ? doc.maxPackageHeightCm : null,
  freeShippingMinAmount:
    typeof doc.freeShippingMinAmount === 'number' ? doc.freeShippingMinAmount : null,
  minOrderAmount: typeof doc.minOrderAmount === 'number' ? doc.minOrderAmount : null,
  isDefault: Boolean(doc.isDefault),
  isActive: doc.isActive !== false,
  postalCodes: Array.isArray(doc.postalCodes) ? doc.postalCodes : [],
  coverageSummary: Array.isArray(doc.coverageSummary) ? doc.coverageSummary : [],
  updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
});

const settingsFromDoc = (doc: any): ShippingSettings => ({
  id: doc._id.toString(),
  key: 'default',
  pickupEnabled: doc.pickupEnabled !== false,
  pickupLabel: doc.pickupLabel || DEFAULT_SHIPPING_SETTINGS.pickupLabel,
  pickupDescription: doc.pickupDescription || DEFAULT_SHIPPING_SETTINGS.pickupDescription,
  updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
});

export async function ensureShippingZonesSeeded(): Promise<void> {
  const db = await getDb();
  const collection = db.collection('shipping_zones');
  const count = await collection.countDocuments();
  if (count === 0) {
    const now = new Date();
    await collection.insertMany(
      DEFAULT_SHIPPING_ZONES.map((z) => ({
        ...z,
        updatedAt: now,
      }))
    );
  }
}

export async function getShippingZones(): Promise<ShippingZoneConfig[]> {
  try {
    await ensureShippingZonesSeeded();
    const db = await getDb();
    const docs = await db
      .collection('shipping_zones')
      .find({})
      .sort({ zoneNumber: 1 })
      .toArray();
    return docs.map(zoneFromDoc);
  } catch (error) {
    console.error('Error fetching shipping zones, using defaults:', error);
    const now = new Date().toISOString();
    return DEFAULT_SHIPPING_ZONES.map((z, idx) => ({
      ...z,
      id: `default-zone-${idx + 1}`,
      updatedAt: now,
    }));
  }
}

export async function getShippingSettings(): Promise<ShippingSettings> {
  try {
    const db = await getDb();
    const collection = db.collection('shipping_settings');
    let doc = await collection.findOne({ key: 'default' });
    if (!doc) {
      const now = new Date();
      const inserted = await collection.insertOne({
        ...DEFAULT_SHIPPING_SETTINGS,
        updatedAt: now,
      });
      doc = await collection.findOne({ _id: inserted.insertedId });
    }
    return settingsFromDoc(doc);
  } catch (error) {
    console.error('Error fetching shipping settings, using defaults:', error);
    return {
      ...DEFAULT_SHIPPING_SETTINGS,
      id: 'default-settings',
      updatedAt: new Date().toISOString(),
    };
  }
}

export async function getPublicShippingSummary(): Promise<PublicShippingSummary> {
  const [zones, settings] = await Promise.all([
    getShippingZones(),
    getShippingSettings(),
  ]);

  const publicZones: PublicShippingZoneSummary[] = zones
    .filter((z) => z.isActive)
    .map(({ postalCodes, ...rest }) => ({
      ...rest,
      postalCodesCount: postalCodes.length,
    }));

  return {
    zones: publicZones,
    settings,
  };
}

export function findZoneForPostalCode(
  zones: ShippingZoneConfig[],
  numericCp: number
): ShippingZoneConfig | undefined {
  const direct = zones.find(
    (z) => !z.isDefault && z.postalCodes.includes(numericCp)
  );
  if (direct) return direct;
  return zones.find((z) => z.isDefault);
}

const fitsInBox = (
  item: { lengthCm: number; widthCm: number; heightCm: number },
  box: { lengthCm: number | null; widthCm: number | null; heightCm: number | null }
): boolean => {
  if (!box.lengthCm && !box.widthCm && !box.heightCm) return true;
  const itemSorted = [item.lengthCm || 0, item.widthCm || 0, item.heightCm || 0].sort(
    (a, b) => b - a
  );
  const boxSorted = [
    box.lengthCm ?? Infinity,
    box.widthCm ?? Infinity,
    box.heightCm ?? Infinity,
  ].sort((a, b) => b - a);
  return (
    itemSorted[0] <= boxSorted[0] &&
    itemSorted[1] <= boxSorted[1] &&
    itemSorted[2] <= boxSorted[2]
  );
};

export interface ComputeShippingQuoteParams {
  deliveryMethod: DeliveryMethod;
  postalCode?: string | null;
  subtotal: number;
  items: Pick<PopulatedCartItem, 'name' | 'quantity' | 'weightGrams' | 'dimensions'>[];
  zones: ShippingZoneConfig[];
  settings: ShippingSettings;
}

export function computeShippingQuote({
  deliveryMethod,
  postalCode,
  subtotal,
  items,
  zones,
  settings,
}: ComputeShippingQuoteParams): ShippingQuote {
  const totalWeightGrams = items.reduce(
    (acc, item) => acc + Math.max(0, item.weightGrams || 0) * item.quantity,
    0
  );
  const totalWeightKg = totalWeightGrams / 1000;

  if (deliveryMethod === 'pickup') {
    if (!settings.pickupEnabled) {
      return {
        eligible: false,
        cost: 0,
        deliveryMethod: 'pickup',
        zoneNumber: null,
        zoneName: settings.pickupLabel,
        freeShippingApplied: false,
        remainingForFreeShipping: null,
        totalWeightGrams,
        billableWeightKg: 0,
        message: 'El retiro en punto de encuentro no está habilitado actualmente.',
        reason: 'pickup_disabled',
      };
    }

    return {
      eligible: true,
      cost: 0,
      deliveryMethod: 'pickup',
      zoneNumber: null,
      zoneName: settings.pickupLabel,
      freeShippingApplied: true,
      remainingForFreeShipping: null,
      totalWeightGrams,
      billableWeightKg: 0,
      message: settings.pickupDescription,
    };
  }

  const numericCp = normalizeArgentinePostalCode(postalCode);
  if (!numericCp) {
    return {
      eligible: false,
      cost: 0,
      deliveryMethod: 'shipping',
      zoneNumber: null,
      zoneName: '',
      freeShippingApplied: false,
      remainingForFreeShipping: null,
      totalWeightGrams,
      billableWeightKg: 0,
      message: 'Código postal inválido. Ingresá un código postal argentino de 4 dígitos (ej. 1876 o B1876).',
      reason: 'invalid_cp',
    };
  }

  const zone = findZoneForPostalCode(zones, numericCp);
  if (!zone || !zone.isActive) {
    return {
      eligible: false,
      cost: 0,
      deliveryMethod: 'shipping',
      zoneNumber: zone?.zoneNumber ?? null,
      zoneName: zone?.name ?? '',
      freeShippingApplied: false,
      remainingForFreeShipping: null,
      totalWeightGrams,
      billableWeightKg: 0,
      message: 'Actualmente no realizamos envíos a la zona de ese código postal.',
      reason: 'zone_inactive',
    };
  }

  // 1. Validar monto mínimo de compra en la zona (ej. Zona 1 si se configura)
  if (zone.minOrderAmount !== null && zone.minOrderAmount > 0 && subtotal < zone.minOrderAmount) {
    const missing = zone.minOrderAmount - subtotal;
    return {
      eligible: false,
      cost: 0,
      deliveryMethod: 'shipping',
      zoneNumber: zone.zoneNumber,
      zoneName: zone.name,
      freeShippingApplied: false,
      remainingForFreeShipping: null,
      totalWeightGrams,
      billableWeightKg: totalWeightKg,
      message: `El envío a ${zone.name} requiere una compra mínima de $${formatPrice(zone.minOrderAmount)} (te faltan $${formatPrice(missing)}). También podés elegir retiro en Bernal sin mínimo.`,
      reason: 'below_min_order',
    };
  }

  // 2. Validar límites máximos de caja por producto
  const oversizedItem = items.find(
    (item) =>
      item.dimensions &&
      !fitsInBox(item.dimensions, {
        lengthCm: zone.maxPackageLengthCm,
        widthCm: zone.maxPackageWidthCm,
        heightCm: zone.maxPackageHeightCm,
      })
  );
  if (oversizedItem) {
    return {
      eligible: false,
      cost: 0,
      deliveryMethod: 'shipping',
      zoneNumber: zone.zoneNumber,
      zoneName: zone.name,
      freeShippingApplied: false,
      remainingForFreeShipping: null,
      totalWeightGrams,
      billableWeightKg: totalWeightKg,
      message: `El producto "${oversizedItem.name}" supera las dimensiones máximas de embalaje para ${zone.name} (${zone.maxPackageLengthCm}×${zone.maxPackageWidthCm}×${zone.maxPackageHeightCm} cm). Coordiná el envío por WhatsApp o elegí retiro en Bernal.`,
      reason: 'oversized',
    };
  }

  // 3. Validar peso máximo permitido en la zona
  let extraWeightCost = 0;
  if (zone.maxWeightKg !== null && zone.maxWeightKg > 0 && totalWeightKg > zone.maxWeightKg) {
    if (zone.overweightPolicy === 'charge_extra' && zone.extraKgPrice && zone.extraKgPrice > 0) {
      const extraKg = Math.ceil(totalWeightKg - zone.maxWeightKg);
      extraWeightCost = extraKg * zone.extraKgPrice;
    } else {
      return {
        eligible: false,
        cost: 0,
        deliveryMethod: 'shipping',
        zoneNumber: zone.zoneNumber,
        zoneName: zone.name,
        freeShippingApplied: false,
        remainingForFreeShipping: null,
        totalWeightGrams,
        billableWeightKg: totalWeightKg,
        message: `Tu pedido pesa ${totalWeightKg.toFixed(2)} kg y supera el límite de ${zone.maxWeightKg} kg para ${zone.name}. Podés dividir tu compra, elegir retiro en Bernal o cotizar un flete especial por WhatsApp.`,
        reason: 'overweight',
      };
    }
  }

  // 4. Determinar peso facturable real (para per_kg)
  const billableWeightKg =
    zone.pricingMode === 'per_kg'
      ? Math.max(zone.minWeightKg || 1, Math.ceil(totalWeightKg || 0.01))
      : Number(totalWeightKg.toFixed(2));

  // 5. Verificar bonificación de envío gratis
  const hasFreeThreshold = zone.freeShippingMinAmount !== null;
  const freeShippingApplied =
    hasFreeThreshold && subtotal >= (zone.freeShippingMinAmount as number);

  if (freeShippingApplied) {
    const cost = extraWeightCost;
    const message =
      cost === 0
        ? `¡Envío gratis a ${zone.name}!`
        : `¡Envío base gratis a ${zone.name}! Se aplica recargo de $${formatPrice(extraWeightCost)} por exceder los ${zone.maxWeightKg} kg.`;

    return {
      eligible: true,
      cost,
      deliveryMethod: 'shipping',
      zoneNumber: zone.zoneNumber,
      zoneName: zone.name,
      freeShippingApplied: true,
      remainingForFreeShipping: 0,
      totalWeightGrams,
      billableWeightKg,
      message,
    };
  }

  // 6. Calcular tarifa estándar
  let baseCost = 0;
  if (zone.pricingMode === 'fixed') {
    baseCost = zone.basePrice;
  } else {
    // per_kg: si hay maxWeightKg y charge_extra, cobra tarifa base hasta maxWeightKg y extraKgPrice por encima
    if (
      zone.maxWeightKg !== null &&
      zone.maxWeightKg > 0 &&
      totalWeightKg > zone.maxWeightKg &&
      extraWeightCost > 0
    ) {
      const cappedKg = Math.max(zone.minWeightKg || 1, Math.ceil(zone.maxWeightKg));
      baseCost = cappedKg * zone.pricePerKg;
    } else {
      baseCost = billableWeightKg * zone.pricePerKg;
    }
  }

  const totalCost = Math.max(0, Math.round(baseCost + extraWeightCost));
  const remainingForFreeShipping =
    hasFreeThreshold && (zone.freeShippingMinAmount as number) > subtotal
      ? (zone.freeShippingMinAmount as number) - subtotal
      : null;

  let message = `Envío a ${zone.name}`;
  if (zone.pricingMode === 'per_kg') {
    message += ` (${billableWeightKg} kg facturables)`;
  }
  if (extraWeightCost > 0 && zone.maxWeightKg) {
    message += `. Incluye recargo por exceder ${zone.maxWeightKg} kg`;
  }
  if (remainingForFreeShipping !== null && remainingForFreeShipping > 0) {
    message += `. ¡Agregá $${formatPrice(remainingForFreeShipping)} más para obtener envío gratis!`;
  }

  return {
    eligible: true,
    cost: totalCost,
    deliveryMethod: 'shipping',
    zoneNumber: zone.zoneNumber,
    zoneName: zone.name,
    freeShippingApplied: totalCost === 0,
    remainingForFreeShipping,
    totalWeightGrams,
    billableWeightKg,
    message,
  };
}
