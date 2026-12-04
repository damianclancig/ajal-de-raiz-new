/*
 * Copyright 2026 Clancig FullstackWeb
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */


'use client';

import { useTransition, useState, useEffect, useCallback } from 'react';
import { useCart } from '@/contexts/cart-context';
import { useLanguage } from '@/hooks/use-language';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Loader2,
  Trash2,
  Wallet,
  Landmark,
  CreditCard,
  Building,
  Truck,
  MapPin,
  Scale,
  AlertTriangle,
  MessageCircle,
  CheckCircle2,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { createOrder } from '@/lib/actions';
import { calculateCartShipping } from '@/lib/shipping-actions';
import { NO_IMAGE_URL, formatPrice, cn } from '@/lib/utils';
import { getMissingAddressFields, isShippingAddressComplete } from '@/lib/address-utils';
import type {
  DeliveryMethod,
  PaymentMethod,
  ShippingQuote,
  ShippingSettings,
  User,
} from '@/lib/types';
import { useRouter } from 'next/navigation';
import CompleteProfileForm from '@/components/auth/complete-profile-form';
import { useNotification } from '@/contexts/notification-context';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface CartClientProps {
  user: User | null;
  shippingSettings: ShippingSettings;
}

const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '5491168793296';

export default function CartClient({ user, shippingSettings }: CartClientProps) {
  const { cart, loading, updateQuantity, removeFromCart, clearCart } = useCart();
  const { t, language } = useLanguage();
  const [isCheckoutPending, startCheckoutTransition] = useTransition();
  const [isCalculatingShipping, startShippingTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const { refreshPendingCount } = useNotification();

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('shipping');
  const [postalCode, setPostalCode] = useState(user?.address?.zipCode || '');
  const [shippingQuote, setShippingQuote] = useState<ShippingQuote | null>(null);

  useEffect(() => {
    if (user?.address?.zipCode) {
      setPostalCode(user.address.zipCode);
    }
  }, [user?.address?.zipCode]);

  const runShippingCalculation = useCallback(
    (method: DeliveryMethod, cpOverride?: string) => {
      const targetCp = cpOverride !== undefined ? cpOverride : postalCode;
      if (method === 'shipping' && !targetCp.trim()) {
        setShippingQuote(null);
        return;
      }

      startShippingTransition(async () => {
        const quote = await calculateCartShipping({
          deliveryMethod: method,
          postalCode: method === 'shipping' ? targetCp : undefined,
        });
        setShippingQuote(quote);
      });
    },
    [postalCode]
  );

  // Recalcular envío automáticamente ante cambios de carrito o modalidad de entrega
  useEffect(() => {
    if (!cart || cart.items.length === 0) {
      setShippingQuote(null);
      return;
    }

    if (deliveryMethod === 'pickup') {
      runShippingCalculation('pickup');
      return;
    }

    if (postalCode.trim()) {
      const timer = setTimeout(() => {
        runShippingCalculation('shipping', postalCode);
      }, 250);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    deliveryMethod,
    cart?.totalPrice,
    cart?.totalWeightGrams,
    cart?.items.length,
    user?.address?.zipCode,
  ]);

  const handleManualShippingCalculation = () => {
    if (!postalCode.trim()) {
      toast({
        title: t('Error_Title'),
        description: t('Enter_Postal_Code_Error'),
        variant: 'destructive',
      });
      return;
    }
    runShippingCalculation('shipping', postalCode);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleManualShippingCalculation();
    }
  };

  const hasValidPhone = Boolean(user?.phone && user.phone.replace(/\D/g, '').length >= 6);
  const addressComplete = isShippingAddressComplete(user?.address);

  const handleProceedToCheckout = () => {
    if (!user) {
      router.push('/login');
      return;
    }

    if (deliveryMethod === 'pickup') {
      if (!hasValidPhone) {
        toast({
          title: t('Complete_Contact_Title'),
          description: t('Complete_Phone_For_Pickup_Desc'),
        });
        setIsAddressModalOpen(true);
        return;
      }
      if (!shippingQuote?.eligible) {
        toast({
          title: t('Shipping_Error_Title'),
          description: shippingQuote?.message || t('Pickup_Unavailable'),
          variant: 'destructive',
        });
        return;
      }
      setIsPaymentModalOpen(true);
      return;
    }

    // Envío a domicilio: exigir dirección completa + teléfono + cotización elegible
    if (!addressComplete || !hasValidPhone) {
      const missing = getMissingAddressFields(user.address);
      if (!hasValidPhone) missing.unshift('Teléfono / WhatsApp');
      toast({
        title: t('Complete_Shipping_Address_Title'),
        description: `Faltan completar: ${missing.join(', ')}.`,
      });
      setIsAddressModalOpen(true);
      return;
    }

    if (!shippingQuote) {
      runShippingCalculation('shipping', user.address?.zipCode || postalCode);
      toast({
        title: t('Calculating_Shipping'),
        description: t('Wait_Shipping_Calc_Desc'),
      });
      return;
    }

    if (!shippingQuote.eligible) {
      toast({
        title: t('Shipping_Error_Title'),
        description: shippingQuote.message,
        variant: 'destructive',
      });
      return;
    }

    // Verificar si el CP cotizado coincide con el de la dirección guardada
    const savedCp = (user.address?.zipCode || '').trim().toUpperCase();
    const currentCp = postalCode.trim().toUpperCase();
    if (savedCp && currentCp && savedCp !== currentCp) {
      toast({
        title: t('Postal_Code_Mismatch_Title'),
        description: t('Postal_Code_Mismatch_Desc'),
        variant: 'destructive',
      });
      setIsAddressModalOpen(true);
      return;
    }

    setIsPaymentModalOpen(true);
  };

  const handleCreateOrder = (paymentMethod: PaymentMethod) => {
    startCheckoutTransition(async () => {
      const result = await createOrder(paymentMethod, deliveryMethod);
      if (result.success) {
        setIsPaymentModalOpen(false);
        if (result.init_point) {
          router.push(result.init_point);
        } else {
          toast({
            title: t('Order_Success_Title'),
            description: t('Order_Success_Desc'),
          });
          await refreshPendingCount();
          clearCart();
          router.push('/orders');
        }
      } else {
        toast({
          variant: 'destructive',
          title: t('Error_Title'),
          description: result.message || t('Order_Error_Desc'),
        });
      }
    });
  };

  const subtotal = cart?.totalPrice || 0;
  const effectiveShippingCost =
    shippingQuote && shippingQuote.eligible ? shippingQuote.cost : 0;
  const finalTotal = subtotal + effectiveShippingCost;
  const totalWeightKg = ((cart?.totalWeightGrams || 0) / 1000).toFixed(2);

  const buildWhatsappOverweightUrl = () => {
    const itemsSummary = (cart?.items || [])
      .map((i) => `${i.quantity}x ${i.name}`)
      .join(', ');
    const text = `Hola! Quiero cotizar un envío especial para mi pedido (${itemsSummary}) — Peso total: ${totalWeightKg} kg — Código Postal: ${postalCode || 'Sin indicar'}.`;
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[calc(100vh-20rem)]">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="container py-12 text-center flex flex-col items-center">
        <div className="relative w-48 h-48 mb-6">
          <Image
            src="https://res.cloudinary.com/dqh1coa3c/image/upload/v1754481735/ajal-de-raiz/Empty_Cart_yidvrj.png"
            alt="Empty shopping cart"
            fill
            className="object-contain"
            sizes="192px"
            data-ai-hint="empty cart"
          />
        </div>
        <h1 className="font-headline text-3xl mb-4">{t('Your_cart_is_empty')}</h1>
        <p className="text-muted-foreground mb-6">{t('Looks_like_you_havent_added_anything')}</p>
        <Button asChild>
          <Link href="/products">{t('Go_Shopping')}</Link>
        </Button>
      </div>
    );
  }

  const isQuoteBlocked = shippingQuote !== null && !shippingQuote.eligible;
  const showWhatsappFallback =
    shippingQuote?.reason === 'overweight' || shippingQuote?.reason === 'oversized';

  return (
    <div className="container py-8 md:py-12">
      <h1 className="font-headline text-4xl font-bold mb-8">{t('Shopping_Cart')}</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {cart.items.map((item) => {
                  const imageUrl = (item.image || NO_IMAGE_URL).replace(/\.(mp4|webm)$/i, '.jpg');

                  return (
                    <div
                      key={item.productId}
                      className="flex flex-col md:flex-row items-start md:items-center p-4 gap-4"
                    >
                      <div className="flex items-center gap-4 flex-grow w-full">
                        <div className="relative h-20 w-20 md:h-24 md:w-24 rounded-md overflow-hidden flex-shrink-0">
                          <Image
                            src={imageUrl}
                            alt={item.name}
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 80px, 96px"
                          />
                        </div>
                        <div className="flex-grow">
                          <Link href={`/products/${item.slug}`}>
                            <h3 className="font-semibold hover:text-primary">{item.name}</h3>
                          </Link>
                          <p className="text-sm text-muted-foreground">
                            ${formatPrice(item.price, language)}
                          </p>
                          {item.weightGrams > 0 && (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {((item.weightGrams * item.quantity) / 1000).toFixed(2)} kg
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-4 w-full md:w-auto mt-4 md:mt-0">
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            min="1"
                            max={item.countInStock}
                            value={item.quantity}
                            onChange={(e) => {
                              const parsed = parseInt(e.target.value, 10);
                              if (!isNaN(parsed) && parsed >= 1) {
                                updateQuantity(item.productId, parsed);
                              }
                            }}
                            className="w-20 text-center"
                            aria-label={`Quantity for ${item.name}`}
                          />
                        </div>
                        <div className="text-right font-medium w-28">
                          ${formatPrice(item.price * item.quantity, language)}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeFromCart(item.productId)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                          <span className="sr-only">Remove {item.name}</span>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>{t('Order_Summary')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Selector de modalidad de entrega */}
              <div className="space-y-2.5">
                <Label className="text-sm font-semibold">{t('Delivery_Method')}</Label>
                <RadioGroup
                  value={deliveryMethod}
                  onValueChange={(val: DeliveryMethod) => setDeliveryMethod(val)}
                  className="grid gap-2.5"
                >
                  <label
                    htmlFor="delivery-shipping"
                    className={cn(
                      'flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors',
                      deliveryMethod === 'shipping'
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:bg-muted/40'
                    )}
                  >
                    <RadioGroupItem value="shipping" id="delivery-shipping" className="mt-0.5" />
                    <div className="flex-1 text-sm">
                      <div className="font-medium flex items-center gap-1.5">
                        <Truck className="h-4 w-4 text-primary" />
                        {t('Home_Delivery')}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {t('Home_Delivery_Desc')}
                      </p>
                    </div>
                  </label>

                  {shippingSettings.pickupEnabled && (
                    <label
                      htmlFor="delivery-pickup"
                      className={cn(
                        'flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors',
                        deliveryMethod === 'pickup'
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:bg-muted/40'
                      )}
                    >
                      <RadioGroupItem value="pickup" id="delivery-pickup" className="mt-0.5" />
                      <div className="flex-1 text-sm">
                        <div className="font-medium flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5">
                            <MapPin className="h-4 w-4 text-primary" />
                            {shippingSettings.pickupLabel}
                          </span>
                          <span className="text-xs font-bold text-green-600 dark:text-green-400">
                            {t('Free')}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {shippingSettings.pickupDescription}
                        </p>
                      </div>
                    </label>
                  )}
                </RadioGroup>
              </div>

              {/* Calculadora de Código Postal cuando es envío a domicilio */}
              {deliveryMethod === 'shipping' && (
                <div className="space-y-2 pt-1">
                  <div className="flex gap-2">
                    <Input
                      placeholder={t('Postal_Code_Placeholder')}
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      onKeyDown={handleKeyDown}
                      disabled={isCalculatingShipping}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleManualShippingCalculation}
                      disabled={isCalculatingShipping}
                    >
                      {isCalculatingShipping ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        t('Calculate')
                      )}
                    </Button>
                  </div>

                  {user && (
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="truncate">
                        {addressComplete && user.address
                          ? `${user.address.street} ${user.address.number}, ${user.address.neighborhood} (${user.address.zipCode})`
                          : t('Incomplete_Shipping_Address')}
                      </span>
                      <Button
                        type="button"
                        variant="link"
                        className="h-auto p-0 text-xs ml-2 shrink-0"
                        onClick={() => setIsAddressModalOpen(true)}
                      >
                        {addressComplete ? t('Edit') : t('Complete')}
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* Mensaje de cotización */}
              {shippingQuote && (
                <Alert
                  variant={isQuoteBlocked ? 'destructive' : 'default'}
                  className={cn(
                    shippingQuote.eligible &&
                      shippingQuote.cost === 0 &&
                      'border-green-500/60 bg-green-500/10 text-green-800 dark:text-green-300',
                    shippingQuote.eligible &&
                      shippingQuote.cost > 0 &&
                      'border-amber-500/60 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                  )}
                >
                  {isQuoteBlocked ? (
                    <AlertTriangle className="h-4 w-4" />
                  ) : shippingQuote.cost === 0 ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <Truck className="h-4 w-4" />
                  )}
                  <AlertDescription className="text-xs space-y-2">
                    <p>{shippingQuote.message}</p>
                    {showWhatsappFallback && (
                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="w-full mt-2 bg-background text-foreground"
                      >
                        <a
                          href={buildWhatsappOverweightUrl()}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle className="mr-2 h-4 w-4 text-[#25D366]" />
                          {t('Quote_Via_WhatsApp')}
                        </a>
                      </Button>
                    )}
                  </AlertDescription>
                </Alert>
              )}

              <Separator />

              {/* Resumen económico */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('Subtotal')}</span>
                  <span>${formatPrice(subtotal, language)}</span>
                </div>
                {cart.totalWeightGrams > 0 && (
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Scale className="h-3.5 w-3.5" />
                      {t('Estimated_Weight')}
                    </span>
                    <span>{totalWeightKg} kg</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {deliveryMethod === 'pickup' ? t('Pickup') : t('Shipping')}
                  </span>
                  <span>
                    {isCalculatingShipping ? (
                      <Loader2 className="h-4 w-4 animate-spin inline" />
                    ) : shippingQuote && shippingQuote.eligible ? (
                      shippingQuote.cost === 0 ? (
                        <span className="font-bold text-green-600 dark:text-green-400">
                          {t('Free')}
                        </span>
                      ) : (
                        `$${formatPrice(shippingQuote.cost, language)}`
                      )
                    ) : (
                      <span className="text-muted-foreground">{t('To_Calculate')}</span>
                    )}
                  </span>
                </div>
              </div>

              <Separator />

              <div className="flex justify-between font-bold text-lg">
                <span>{t('Total')}</span>
                <span>${formatPrice(finalTotal, language)}</span>
              </div>
            </CardContent>

            <CardFooter className="flex-col gap-3">
              <Button
                size="lg"
                className="w-full"
                onClick={handleProceedToCheckout}
                disabled={isCalculatingShipping || isQuoteBlocked}
              >
                {t('Proceed_to_Checkout')}
              </Button>

              {/* Modal de selección de método de pago */}
              <AlertDialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t('Payment_Method')}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t('Payment_Method_Desc')}
                    </AlertDialogDescription>
                  </AlertDialogHeader>

                  <div className="rounded-md bg-muted/50 p-3 text-sm space-y-1">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('Subtotal')}</span>
                      <span>${formatPrice(subtotal, language)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {shippingQuote?.zoneName || t('Shipping')}
                      </span>
                      <span>
                        {effectiveShippingCost === 0
                          ? t('Free')
                          : `$${formatPrice(effectiveShippingCost, language)}`}
                      </span>
                    </div>
                    <Separator className="my-1" />
                    <div className="flex justify-between font-bold">
                      <span>{t('Total')}</span>
                      <span>${formatPrice(finalTotal, language)}</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => handleCreateOrder('Efectivo')}
                      disabled={isCheckoutPending}
                    >
                      {isCheckoutPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Wallet className="mr-2 h-4 w-4" />
                      )}
                      {t('Pay_in_Cash')}
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => handleCreateOrder('Transferencia Bancaria')}
                      disabled={isCheckoutPending}
                    >
                      {isCheckoutPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Landmark className="mr-2 h-4 w-4" />
                      )}
                      {t('Pay_by_Bank_Transfer')}
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => handleCreateOrder('MercadoPago')}
                      disabled={isCheckoutPending}
                    >
                      {isCheckoutPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <CreditCard className="mr-2 h-4 w-4" />
                      )}
                      {t('Pay_with_MercadoPago')}
                    </Button>
                  </div>
                  <AlertDialogFooter>
                    <AlertDialogCancel disabled={isCheckoutPending}>
                      {t('Cancel')}
                    </AlertDialogCancel>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              {/* Modal de Dirección / Datos de Contacto */}
              <AlertDialog open={isAddressModalOpen} onOpenChange={setIsAddressModalOpen}>
                <AlertDialogContent className="max-w-2xl">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2">
                      <Building className="h-5 w-5 text-primary" />
                      {deliveryMethod === 'pickup'
                        ? t('Complete_Contact_Title')
                        : t('Complete_Shipping_Address_Title')}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {deliveryMethod === 'pickup'
                        ? t('Complete_Phone_For_Pickup_Desc')
                        : t('Complete_Shipping_Address_Desc')}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <div className="max-h-[70vh] overflow-y-auto p-1">
                    <CompleteProfileForm
                      user={user}
                      isSubmitting={false}
                      requireAddress={deliveryMethod === 'shipping'}
                      requirePhone={true}
                      hideAddressSection={deliveryMethod === 'pickup'}
                      onSuccess={(savedZipCode) => {
                        setIsAddressModalOpen(false);
                        if (savedZipCode && deliveryMethod === 'shipping') {
                          setPostalCode(savedZipCode);
                          runShippingCalculation('shipping', savedZipCode);
                        }
                        toast({
                          title: t('Data_Saved_Title'),
                          description: t('Data_Saved_Proceed_Desc'),
                        });
                        router.refresh();
                      }}
                    />
                  </div>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t('Cancel')}</AlertDialogCancel>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
