import { getShippingSettings, getShippingZones } from '@/lib/shipping-service';
import ShippingAdminClient from './_components/shipping-admin-client';

export const dynamic = 'force-dynamic';

export default async function AdminShippingPage() {
  const [zones, settings] = await Promise.all([
    getShippingZones(),
    getShippingSettings(),
  ]);

  return <ShippingAdminClient initialZones={zones} initialSettings={settings} />;
}
