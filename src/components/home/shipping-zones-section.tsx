'use client';

import React, { useState, useTransition } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Truck,
  MapPin,
  Package,
  Search,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Scale,
} from 'lucide-react';
import type { PublicShippingSummary, PublicShippingZoneSummary } from '@/lib/types';
import { lookupPostalCodeZone } from '@/lib/shipping-actions';
import { useLanguage } from '@/hooks/use-language';
import { formatPrice, cn } from '@/lib/utils';

interface ShippingZonesSectionProps {
  shippingSummary: PublicShippingSummary;
}

export default function ShippingZonesSection({ shippingSummary }: ShippingZonesSectionProps) {
  const { t, language } = useLanguage();
  const [cpInput, setCpInput] = useState('');
  const [lookupResult, setLookupResult] = useState<{
    valid: boolean;
    zoneNumber?: number;
    message: string;
  } | null>(null);
  const [openAccordion, setOpenAccordion] = useState<string>('');
  const [isChecking, startChecking] = useTransition();

  const { zones, settings } = shippingSummary;

  const handleCheckCp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpInput.trim()) return;
    startChecking(async () => {
      const res = await lookupPostalCodeZone(cpInput);
      setLookupResult(res);
      if (res.valid && res.zoneNumber) {
        setOpenAccordion(`zone-${res.zoneNumber}`);
      }
    });
  };

  const renderPrimaryPriceLine = (zone: PublicShippingZoneSummary) => {
    if (zone.freeShippingMinAmount === 0 && zone.basePrice === 0 && zone.pricingMode === 'fixed') {
      return (
        <span className="text-green-600 dark:text-green-400 font-bold">
          $0 — Envío sin cargo
          {zone.minOrderAmount && zone.minOrderAmount > 0
            ? ` (compra mín. $${formatPrice(zone.minOrderAmount, language)})`
            : ' sin mínimo de compra'}
        </span>
      );
    }

    if (zone.pricingMode === 'fixed') {
      return (
        <span className="text-primary font-bold">
          Costo fijo ${formatPrice(zone.basePrice, language)}
          {zone.maxWeightKg ? ` (hasta ${zone.maxWeightKg} kg)` : ''}
        </span>
      );
    }

    return (
      <span className="text-primary font-bold">
        ${formatPrice(zone.pricePerKg, language)} por kg
        {zone.minWeightKg > 0 ? ` (mín. ${zone.minWeightKg} kg)` : ''}
      </span>
    );
  };

  return (
    <section id="shipping-zones" className="container py-12 md:py-20 scroll-mt-16">
      <div className="text-center mb-10">
        <h2 className="font-headline text-3xl md:text-4xl font-bold">
          {t('Shipping_Zones_Title')}
        </h2>
        <p className="text-muted-foreground mt-2 text-base md:text-lg max-w-2xl mx-auto">
          {t('Shipping_Zones_Subtitle')}
        </p>
      </div>

      <div className="max-w-4xl mx-auto space-y-6">
        {/* Punto de encuentro en Bernal + Verificador rápido de CP */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {settings.pickupEnabled && (
            <Card className="border-primary/40 bg-primary/5">
              <CardContent className="p-5 flex items-start gap-4">
                <div className="bg-primary/15 p-3 rounded-full shrink-0">
                  <MapPin className="h-6 w-6 text-primary" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-base">{settings.pickupLabel}</h3>
                    <Badge className="bg-green-600 hover:bg-green-600 text-white border-0">
                      {t('Free')}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{settings.pickupDescription}</p>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className={cn(!settings.pickupEnabled && 'md:col-span-2')}>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Search className="h-4 w-4 text-primary" />
                <span>¿A qué zona corresponde tu código postal?</span>
              </div>
              <form onSubmit={handleCheckCp} className="flex gap-2">
                <Input
                  value={cpInput}
                  onChange={(e) => setCpInput(e.target.value)}
                  placeholder={t('Check_Your_Zone_Placeholder')}
                  disabled={isChecking}
                />
                <Button type="submit" variant="secondary" disabled={isChecking}>
                  {isChecking ? <Loader2 className="h-4 w-4 animate-spin" /> : t('Check_Zone')}
                </Button>
              </form>
              {lookupResult && (
                <Alert
                  variant={lookupResult.valid ? 'default' : 'destructive'}
                  className={cn(
                    'py-2',
                    lookupResult.valid &&
                      'border-primary/50 bg-primary/5 text-foreground'
                  )}
                >
                  {lookupResult.valid ? (
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                  ) : (
                    <AlertTriangle className="h-4 w-4" />
                  )}
                  <AlertDescription className="text-xs">{lookupResult.message}</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Acordeón de Zonas */}
        <Accordion
          type="single"
          collapsible
          value={openAccordion}
          onValueChange={setOpenAccordion}
          className="w-full space-y-3"
        >
          {zones.map((zone) => {
            const isOwnDelivery = zone.pricingMode === 'fixed';
            const isMatched = lookupResult?.valid && lookupResult.zoneNumber === zone.zoneNumber;

            return (
              <AccordionItem
                key={zone.id}
                value={`zone-${zone.zoneNumber}`}
                className={cn(
                  'rounded-lg border bg-card px-4 transition-colors',
                  isMatched && 'border-primary ring-1 ring-primary/30'
                )}
              >
                <AccordionTrigger className="hover:no-underline py-4">
                  <div className="flex items-start sm:items-center gap-4 text-left w-full pr-2">
                    <div className="bg-primary/10 p-3 rounded-full flex-shrink-0">
                      {isOwnDelivery ? (
                        <Truck className="h-5 w-5 text-primary" />
                      ) : (
                        <Package className="h-5 w-5 text-primary" />
                      )}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-base sm:text-lg">{zone.name}</h3>
                        <Badge variant="secondary" className="text-[11px] font-normal">
                          {isOwnDelivery ? 'Reparto propio' : 'Flete / Correo embalado'}
                        </Badge>
                        {zone.freeShippingMinAmount !== null && zone.freeShippingMinAmount > 0 && (
                          <Badge
                            variant="outline"
                            className="text-[11px] border-green-600/50 text-green-700 dark:text-green-400"
                          >
                            <Sparkles className="h-3 w-3 mr-1" />
                            Gratis desde ${formatPrice(zone.freeShippingMinAmount, language)}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm">{renderPrimaryPriceLine(zone)}</p>
                    </div>
                  </div>
                </AccordionTrigger>

                <AccordionContent>
                  <div className="pl-4 border-l-2 border-primary/50 ml-6 space-y-4 py-3 text-sm">
                    {zone.description && (
                      <p className="text-muted-foreground">{zone.description}</p>
                    )}

                    {zone.coverageSummary.length > 0 && (
                      <div>
                        <h4 className="font-semibold mb-1.5">Cobertura:</h4>
                        <ul className="list-disc list-inside text-muted-foreground space-y-1">
                          {zone.coverageSummary.map((area, idx) => (
                            <li key={idx}>{area}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div>
                      <h4 className="font-semibold mb-1.5">Tarifas y Condiciones:</h4>
                      <ul className="list-disc list-inside text-muted-foreground space-y-1">
                        <li>
                          {zone.pricingMode === 'fixed' ? (
                            <>
                              Tarifa fija:{' '}
                              <strong className="text-foreground">
                                ${formatPrice(zone.basePrice, language)}
                              </strong>
                            </>
                          ) : (
                            <>
                              Tarifa por peso:{' '}
                              <strong className="text-foreground">
                                ${formatPrice(zone.pricePerKg, language)} por kg
                              </strong>
                              {zone.minWeightKg > 0 && ` (mínimo facturable ${zone.minWeightKg} kg)`}
                            </>
                          )}
                        </li>

                        {zone.freeShippingMinAmount !== null && (
                          <li>
                            {zone.freeShippingMinAmount === 0 ? (
                              <strong className="text-green-700 dark:text-green-400">
                                Envío bonificado al 100% en esta zona.
                              </strong>
                            ) : (
                              <>
                                ¡Envío{' '}
                                <strong className="text-green-700 dark:text-green-400">
                                  GRATIS
                                </strong>{' '}
                                en compras desde{' '}
                                <strong className="text-foreground">
                                  ${formatPrice(zone.freeShippingMinAmount, language)}
                                </strong>
                                !
                              </>
                            )}
                          </li>
                        )}

                        {zone.minOrderAmount && zone.minOrderAmount > 0 && (
                          <li>
                            Compra mínima para habilitar envío:{' '}
                            <strong className="text-foreground">
                              ${formatPrice(zone.minOrderAmount, language)}
                            </strong>
                            .
                          </li>
                        )}

                        {zone.maxWeightKg && zone.maxWeightKg > 0 && (
                          <li className="flex items-start gap-1.5 list-none">
                            <Scale className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                            <span>
                              Peso máximo estándar:{' '}
                              <strong className="text-foreground">{zone.maxWeightKg} kg</strong>.{' '}
                              {zone.overweightPolicy === 'charge_extra' && zone.extraKgPrice
                                ? `Cada kg adicional tiene un recargo de $${formatPrice(zone.extraKgPrice, language)}.`
                                : 'Para pedidos más pesados coordinamos envío especial por WhatsApp o podés dividir tu compra.'}
                            </span>
                          </li>
                        )}
                      </ul>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </div>
    </section>
  );
}
