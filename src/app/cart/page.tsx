import CartClient from './_components/cart-client';
import { getCurrentUser } from '@/lib/user-service';
import { getShippingSettings } from '@/lib/shipping-service';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Carrito de Compras',
  description: 'Revisa los productos en tu carrito de compras y procede al pago de forma segura.',
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = 'force-dynamic';

export default async function CartPage() {
  const [user, shippingSettings] = await Promise.all([
    getCurrentUser(),
    getShippingSettings(),
  ]);

  return <CartClient user={user} shippingSettings={shippingSettings} />;
}
