'use server';

import { revalidatePath } from 'next/cache';
import { ObjectId } from 'mongodb';
import { auth } from '@/auth';
import clientPromise from '@/lib/mongodb';
import {
  computeShippingQuote,
  findZoneForPostalCode,
  getShippingSettings,
  getShippingZones,
  normalizeArgentinePostalCode,
} from '@/lib/shipping-service';
import { getPopulatedCart } from '@/lib/actions/cart';
import type {
  DeliveryMethod,
  OverweightPolicy,
  ShippingPricingMode,
  ShippingQuote,
  ShippingSettings,
  ShippingZoneConfig,
} from '@/lib/types';

const getDb = async () => {
  const client = await clientPromise;
  return client.db('ajal-de-raiz');
};

async function requireAdmin(): Promise<boolean> {
  const session = await auth();
  return Boolean(session?.user?.isAdmin);
}

export interface UpdateShippingZonePayload {
  name: string;
  description: string;
  pricingMode: ShippingPricingMode;
  basePrice: number;
  pricePerKg: number;
  minWeightKg: number;
  maxWeightKg: number | null;
  extraKgPrice: number | null;
  overweightPolicy: OverweightPolicy;
  maxPackageLengthCm: number | null;
  maxPackageWidthCm: number | null;
  maxPackageHeightCm: number | null;
  freeShippingMinAmount: number | null;
  minOrderAmount: number | null;
  isActive: boolean;
  coverageSummary: string[];
}

export async function updateShippingZone(
  zoneId: string,
  payload: UpdateShippingZonePayload
): Promise<{ success: boolean; message: string; zone?: ShippingZoneConfig }> {
  if (!(await requireAdmin())) {
    return { success: false, message: 'No autorizado.' };
  }
  if (!ObjectId.isValid(zoneId)) {
    return { success: false, message: 'ID de zona inválido.' };
  }

  try {
    const db = await getDb();
    const collection = db.collection('shipping_zones');

    const sanitizedName = payload.name.trim();
    if (!sanitizedName) {
      return { success: false, message: 'El nombre de la zona es obligatorio.' };
    }

    const numOrZero = (v: number) => (typeof v === 'number' && !isNaN(v) && v >= 0 ? v : 0);
    const nullablePositive = (v: number | null) =>
      v !== null && typeof v === 'number' && !isNaN(v) && v > 0 ? v : null;
    const nullableNonNegative = (v: number | null) =>
      v !== null && typeof v === 'number' && !isNaN(v) && v >= 0 ? v : null;

    const updateDoc = {
      name: sanitizedName,
      description: (payload.description || '').trim(),
      pricingMode: payload.pricingMode === 'per_kg' ? 'per_kg' : 'fixed',
      basePrice: numOrZero(payload.basePrice),
      pricePerKg: numOrZero(payload.pricePerKg),
      minWeightKg: numOrZero(payload.minWeightKg),
      maxWeightKg: nullablePositive(payload.maxWeightKg),
      extraKgPrice: nullablePositive(payload.extraKgPrice),
      overweightPolicy:
        payload.overweightPolicy === 'charge_extra' ? 'charge_extra' : 'block_manual',
      maxPackageLengthCm: nullablePositive(payload.maxPackageLengthCm),
      maxPackageWidthCm: nullablePositive(payload.maxPackageWidthCm),
      maxPackageHeightCm: nullablePositive(payload.maxPackageHeightCm),
      freeShippingMinAmount: nullableNonNegative(payload.freeShippingMinAmount),
      minOrderAmount: nullablePositive(payload.minOrderAmount),
      isActive: Boolean(payload.isActive),
      coverageSummary: payload.coverageSummary
        .map((line) => line.trim())
        .filter((line) => line.length > 0),
      updatedAt: new Date(),
    };

    const result = await collection.updateOne(
      { _id: new ObjectId(zoneId) },
      { $set: updateDoc }
    );

    if (result.matchedCount === 0) {
      return { success: false, message: 'Zona de envío no encontrada.' };
    }

    revalidatePath('/', 'layout');
    revalidatePath('/cart');
    revalidatePath('/admin/shipping');

    const zones = await getShippingZones();
    const updatedZone = zones.find((z) => z.id === zoneId);

    return {
      success: true,
      message: 'Zona de envío actualizada correctamente.',
      zone: updatedZone,
    };
  } catch (error) {
    console.error('Error updating shipping zone:', error);
    return { success: false, message: 'Error al actualizar la zona de envío.' };
  }
}

export async function updateShippingSettings(payload: {
  pickupEnabled: boolean;
  pickupLabel: string;
  pickupDescription: string;
}): Promise<{ success: boolean; message: string; settings?: ShippingSettings }> {
  if (!(await requireAdmin())) {
    return { success: false, message: 'No autorizado.' };
  }

  try {
    const db = await getDb();
    const collection = db.collection('shipping_settings');

    const pickupLabel = payload.pickupLabel.trim() || 'Retiro en punto de encuentro — Bernal';
    const pickupDescription = payload.pickupDescription.trim();

    await collection.updateOne(
      { key: 'default' },
      {
        $set: {
          key: 'default',
          pickupEnabled: Boolean(payload.pickupEnabled),
          pickupLabel,
          pickupDescription,
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );

    revalidatePath('/', 'layout');
    revalidatePath('/cart');
    revalidatePath('/admin/shipping');

    const settings = await getShippingSettings();
    return {
      success: true,
      message: 'Configuración de retiro actualizada correctamente.',
      settings,
    };
  } catch (error) {
    console.error('Error updating shipping settings:', error);
    return { success: false, message: 'Error al guardar la configuración.' };
  }
}

export interface PostalCodeConflict {
  postalCode: number;
  existingZoneId: string;
  existingZoneName: string;
}

export async function addPostalCodesToZone(
  zoneId: string,
  rawPostalCodes: string,
  forceMove = false
): Promise<{
  success: boolean;
  message: string;
  addedCount?: number;
  invalidTokens?: string[];
  conflicts?: PostalCodeConflict[];
  zones?: ShippingZoneConfig[];
}> {
  if (!(await requireAdmin())) {
    return { success: false, message: 'No autorizado.' };
  }
  if (!ObjectId.isValid(zoneId)) {
    return { success: false, message: 'ID de zona inválido.' };
  }

  const tokens = rawPostalCodes
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    return { success: false, message: 'Ingresá al menos un código postal.' };
  }

  const validCodes: number[] = [];
  const invalidTokens: string[] = [];

  for (const token of tokens) {
    const normalized = normalizeArgentinePostalCode(token);
    if (normalized === null) {
      invalidTokens.push(token);
    } else if (!validCodes.includes(normalized)) {
      validCodes.push(normalized);
    }
  }

  if (validCodes.length === 0) {
    return {
      success: false,
      message: `No se encontraron códigos postales válidos (${invalidTokens.join(', ')}).`,
      invalidTokens,
    };
  }

  try {
    const zones = await getShippingZones();
    const targetZone = zones.find((z) => z.id === zoneId);
    if (!targetZone) {
      return { success: false, message: 'Zona destino no encontrada.' };
    }
    if (targetZone.isDefault) {
      return {
        success: false,
        message: 'La zona por defecto (Resto del País) captura automáticamente los CPs no listados.',
      };
    }

    const conflicts: PostalCodeConflict[] = [];
    for (const cp of validCodes) {
      const otherZone = zones.find((z) => z.id !== zoneId && z.postalCodes.includes(cp));
      if (otherZone) {
        conflicts.push({
          postalCode: cp,
          existingZoneId: otherZone.id,
          existingZoneName: otherZone.name,
        });
      }
    }

    if (conflicts.length > 0 && !forceMove) {
      return {
        success: false,
        message: `${conflicts.length} código(s) postal(es) ya pertenecen a otra zona. Confirmá si querés moverlos a ${targetZone.name}.`,
        conflicts,
        invalidTokens,
      };
    }

    const db = await getDb();
    const collection = db.collection('shipping_zones');

    if (conflicts.length > 0 && forceMove) {
      const conflictCps = conflicts.map((c) => c.postalCode);
      await collection.updateMany(
        { _id: { $ne: new ObjectId(zoneId) } },
        {
          $pull: { postalCodes: { $in: conflictCps } } as any,
          $set: { updatedAt: new Date() },
        }
      );
    }

    const mergedCodes = Array.from(new Set([...targetZone.postalCodes, ...validCodes])).sort(
      (a, b) => a - b
    );

    await collection.updateOne(
      { _id: new ObjectId(zoneId) },
      {
        $set: {
          postalCodes: mergedCodes,
          updatedAt: new Date(),
        },
      }
    );

    revalidatePath('/', 'layout');
    revalidatePath('/cart');
    revalidatePath('/admin/shipping');

    const updatedZones = await getShippingZones();
    return {
      success: true,
      message: `Se agregaron ${validCodes.length} código(s) postal(es) a ${targetZone.name}.${
        invalidTokens.length > 0 ? ` Ignorados por inválidos: ${invalidTokens.join(', ')}.` : ''
      }`,
      addedCount: validCodes.length,
      invalidTokens,
      zones: updatedZones,
    };
  } catch (error) {
    console.error('Error adding postal codes:', error);
    return { success: false, message: 'Error al agregar códigos postales.' };
  }
}

export async function removePostalCodeFromZone(
  zoneId: string,
  postalCode: number
): Promise<{ success: boolean; message: string; zones?: ShippingZoneConfig[] }> {
  if (!(await requireAdmin())) {
    return { success: false, message: 'No autorizado.' };
  }
  if (!ObjectId.isValid(zoneId)) {
    return { success: false, message: 'ID de zona inválido.' };
  }

  try {
    const db = await getDb();
    await db.collection('shipping_zones').updateOne(
      { _id: new ObjectId(zoneId) },
      {
        $pull: { postalCodes: postalCode } as any,
        $set: { updatedAt: new Date() },
      }
    );

    revalidatePath('/', 'layout');
    revalidatePath('/cart');
    revalidatePath('/admin/shipping');

    const zones = await getShippingZones();
    return {
      success: true,
      message: `Código postal ${postalCode} eliminado de la zona.`,
      zones,
    };
  } catch (error) {
    console.error('Error removing postal code:', error);
    return { success: false, message: 'Error al eliminar el código postal.' };
  }
}

export async function lookupPostalCodeZone(rawPostalCode: string): Promise<{
  valid: boolean;
  postalCode?: number;
  zoneNumber?: number;
  zoneName?: string;
  isDefaultFallback?: boolean;
  message: string;
}> {
  const cp = normalizeArgentinePostalCode(rawPostalCode);
  if (!cp) {
    return {
      valid: false,
      message: 'Código postal inválido. Debe ser un CP argentino de 4 dígitos (1000 a 9431).',
    };
  }

  const zones = await getShippingZones();
  const matched = findZoneForPostalCode(zones, cp);
  if (!matched) {
    return {
      valid: false,
      postalCode: cp,
      message: 'No hay ninguna zona configurada para este código postal.',
    };
  }

  const isDefaultFallback = matched.isDefault && !matched.postalCodes.includes(cp);
  return {
    valid: true,
    postalCode: cp,
    zoneNumber: matched.zoneNumber,
    zoneName: matched.name,
    isDefaultFallback,
    message: isDefaultFallback
      ? `CP ${cp} no listado explícitamente → aplica ${matched.name} (por defecto).`
      : `CP ${cp} pertenece a ${matched.name}.`,
  };
}

export async function calculateCartShipping(params: {
  deliveryMethod: DeliveryMethod;
  postalCode?: string | null;
}): Promise<ShippingQuote> {
  const session = await auth();
  const [zones, settings] = await Promise.all([
    getShippingZones(),
    getShippingSettings(),
  ]);

  if (!session?.user?.id) {
    return computeShippingQuote({
      deliveryMethod: params.deliveryMethod,
      postalCode: params.postalCode,
      subtotal: 0,
      items: [],
      zones,
      settings,
    });
  }

  const cart = await getPopulatedCart(session.user.id);
  return computeShippingQuote({
    deliveryMethod: params.deliveryMethod,
    postalCode: params.postalCode,
    subtotal: cart?.totalPrice || 0,
    items: cart?.items || [],
    zones,
    settings,
  });
}
