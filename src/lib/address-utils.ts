import type { Address } from './types';

export function isShippingAddressComplete(address?: Address | null): boolean {
  if (!address) return false;
  const required = [
    address.country,
    address.province,
    address.city,
    address.neighborhood,
    address.street,
    address.number,
    address.betweenStreets,
    address.zipCode,
  ];
  return required.every((field) => typeof field === 'string' && field.trim().length > 0);
}

export function getMissingAddressFields(address?: Address | null): string[] {
  const missing: string[] = [];
  if (!address?.country?.trim()) missing.push('País');
  if (!address?.zipCode?.trim()) missing.push('Código Postal');
  if (!address?.province?.trim()) missing.push('Provincia');
  if (!address?.city?.trim()) missing.push('Ciudad');
  if (!address?.neighborhood?.trim()) missing.push('Barrio');
  if (!address?.street?.trim()) missing.push('Calle');
  if (!address?.number?.trim()) missing.push('Número');
  if (!address?.betweenStreets?.trim()) missing.push('Entre calles');
  return missing;
}
