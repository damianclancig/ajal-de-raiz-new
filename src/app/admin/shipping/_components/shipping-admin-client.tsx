'use client';

import React, { useState, useTransition } from 'react';
import type {
  OverweightPolicy,
  ShippingPricingMode,
  ShippingSettings,
  ShippingZoneConfig,
} from '@/lib/types';
import {
  addPostalCodesToZone,
  lookupPostalCodeZone,
  removePostalCodeFromZone,
  updateShippingSettings,
  updateShippingZone,
  type PostalCodeConflict,
} from '@/lib/shipping-actions';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Truck,
  MapPin,
  Search,
  Save,
  Plus,
  X,
  Loader2,
  Scale,
  Box,
  AlertTriangle,
  CheckCircle2,
  ArrowRightLeft,
} from 'lucide-react';
import { formatPrice } from '@/lib/utils';

interface ShippingAdminClientProps {
  initialZones: ShippingZoneConfig[];
  initialSettings: ShippingSettings;
}

interface ZoneFormState {
  name: string;
  description: string;
  pricingMode: ShippingPricingMode;
  basePrice: string;
  pricePerKg: string;
  minWeightKg: string;
  maxWeightKg: string;
  extraKgPrice: string;
  overweightPolicy: OverweightPolicy;
  maxPackageLengthCm: string;
  maxPackageWidthCm: string;
  maxPackageHeightCm: string;
  freeShippingEnabled: boolean;
  freeShippingMinAmount: string;
  minOrderAmount: string;
  isActive: boolean;
  coverageText: string;
}

const toZoneFormState = (zone: ShippingZoneConfig): ZoneFormState => ({
  name: zone.name,
  description: zone.description || '',
  pricingMode: zone.pricingMode,
  basePrice: String(zone.basePrice ?? 0),
  pricePerKg: String(zone.pricePerKg ?? 0),
  minWeightKg: String(zone.minWeightKg ?? 0),
  maxWeightKg: zone.maxWeightKg !== null ? String(zone.maxWeightKg) : '',
  extraKgPrice: zone.extraKgPrice !== null ? String(zone.extraKgPrice) : '',
  overweightPolicy: zone.overweightPolicy || 'block_manual',
  maxPackageLengthCm: zone.maxPackageLengthCm !== null ? String(zone.maxPackageLengthCm) : '',
  maxPackageWidthCm: zone.maxPackageWidthCm !== null ? String(zone.maxPackageWidthCm) : '',
  maxPackageHeightCm: zone.maxPackageHeightCm !== null ? String(zone.maxPackageHeightCm) : '',
  freeShippingEnabled: zone.freeShippingMinAmount !== null,
  freeShippingMinAmount:
    zone.freeShippingMinAmount !== null ? String(zone.freeShippingMinAmount) : '0',
  minOrderAmount: zone.minOrderAmount !== null ? String(zone.minOrderAmount) : '',
  isActive: zone.isActive,
  coverageText: zone.coverageSummary.join('\n'),
});

const parseOptionalNumber = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return isNaN(parsed) ? null : parsed;
};

const MAX_VISIBLE_CPS = 60;

export default function ShippingAdminClient({
  initialZones,
  initialSettings,
}: ShippingAdminClientProps) {
  const { toast } = useToast();
  const [zones, setZones] = useState<ShippingZoneConfig[]>(initialZones);
  const [activeTab, setActiveTab] = useState<string>(initialZones[0]?.id || '');

  // Form states per zone id
  const [zoneForms, setZoneForms] = useState<Record<string, ZoneFormState>>(() =>
    Object.fromEntries(initialZones.map((z) => [z.id, toZoneFormState(z)]))
  );

  // Settings state (Retiro Bernal)
  const [pickupEnabled, setPickupEnabled] = useState(initialSettings.pickupEnabled);
  const [pickupLabel, setPickupLabel] = useState(initialSettings.pickupLabel);
  const [pickupDescription, setPickupDescription] = useState(initialSettings.pickupDescription);

  // Global CP Lookup
  const [lookupInput, setLookupInput] = useState('');
  const [lookupResult, setLookupResult] = useState<{
    valid: boolean;
    message: string;
    zoneNumber?: number;
  } | null>(null);

  // CP Management per zone
  const [newCpsInput, setNewCpsInput] = useState<Record<string, string>>({});
  const [cpFilter, setCpFilter] = useState<Record<string, string>>({});
  const [pendingConflicts, setPendingConflicts] = useState<{
    zoneId: string;
    rawInput: string;
    conflicts: PostalCodeConflict[];
  } | null>(null);

  const [isSavingZone, startSaveZone] = useTransition();
  const [isSavingSettings, startSaveSettings] = useTransition();
  const [isUpdatingCps, startUpdateCps] = useTransition();
  const [isLookingUp, startLookup] = useTransition();

  const updateZoneField = <K extends keyof ZoneFormState>(
    zoneId: string,
    field: K,
    value: ZoneFormState[K]
  ) => {
    setZoneForms((prev) => ({
      ...prev,
      [zoneId]: {
        ...prev[zoneId],
        [field]: value,
      },
    }));
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    startSaveSettings(async () => {
      const res = await updateShippingSettings({
        pickupEnabled,
        pickupLabel,
        pickupDescription,
      });
      if (res.success) {
        toast({ title: 'Configuración guardada', description: res.message });
      } else {
        toast({ title: 'Error', description: res.message, variant: 'destructive' });
      }
    });
  };

  const handleLookupCp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupInput.trim()) return;
    startLookup(async () => {
      const res = await lookupPostalCodeZone(lookupInput);
      setLookupResult(res);
    });
  };

  const handleSaveZone = (zoneId: string) => {
    const form = zoneForms[zoneId];
    if (!form) return;

    startSaveZone(async () => {
      const res = await updateShippingZone(zoneId, {
        name: form.name,
        description: form.description,
        pricingMode: form.pricingMode,
        basePrice: Number(form.basePrice) || 0,
        pricePerKg: Number(form.pricePerKg) || 0,
        minWeightKg: Number(form.minWeightKg) || 0,
        maxWeightKg: parseOptionalNumber(form.maxWeightKg),
        extraKgPrice: parseOptionalNumber(form.extraKgPrice),
        overweightPolicy: form.overweightPolicy,
        maxPackageLengthCm: parseOptionalNumber(form.maxPackageLengthCm),
        maxPackageWidthCm: parseOptionalNumber(form.maxPackageWidthCm),
        maxPackageHeightCm: parseOptionalNumber(form.maxPackageHeightCm),
        freeShippingMinAmount: form.freeShippingEnabled
          ? Number(form.freeShippingMinAmount) || 0
          : null,
        minOrderAmount: parseOptionalNumber(form.minOrderAmount),
        isActive: form.isActive,
        coverageSummary: form.coverageText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
      });

      if (res.success && res.zone) {
        setZones((prev) => prev.map((z) => (z.id === zoneId ? res.zone! : z)));
        setZoneForms((prev) => ({ ...prev, [zoneId]: toZoneFormState(res.zone!) }));
        toast({ title: 'Zona actualizada', description: res.message });
      } else {
        toast({ title: 'Error', description: res.message, variant: 'destructive' });
      }
    });
  };

  const handleAddPostalCodes = (zoneId: string, forceMove = false) => {
    const raw = forceMove
      ? pendingConflicts?.rawInput || ''
      : newCpsInput[zoneId] || '';
    if (!raw.trim()) return;

    startUpdateCps(async () => {
      const res = await addPostalCodesToZone(zoneId, raw, forceMove);
      if (res.success && res.zones) {
        setZones(res.zones);
        setNewCpsInput((prev) => ({ ...prev, [zoneId]: '' }));
        setPendingConflicts(null);
        toast({ title: 'Códigos postales actualizados', description: res.message });
      } else if (res.conflicts && res.conflicts.length > 0) {
        setPendingConflicts({ zoneId, rawInput: raw, conflicts: res.conflicts });
        toast({
          title: 'Conflicto de códigos postales',
          description: res.message,
          variant: 'destructive',
        });
      } else {
        toast({ title: 'Error', description: res.message, variant: 'destructive' });
      }
    });
  };

  const handleRemovePostalCode = (zoneId: string, cp: number) => {
    startUpdateCps(async () => {
      const res = await removePostalCodeFromZone(zoneId, cp);
      if (res.success && res.zones) {
        setZones(res.zones);
        toast({ title: 'Código postal eliminado', description: res.message });
      } else {
        toast({ title: 'Error', description: res.message, variant: 'destructive' });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="font-headline text-3xl md:text-4xl font-bold flex items-center gap-3">
            <Truck className="h-8 w-8 text-primary" />
            Gestión de Envíos y Zonas
          </h1>
          <p className="text-muted-foreground mt-1">
            Administrá tarifas, bonificaciones de envío gratis, pesos máximos, límites de caja, punto de encuentro y códigos postales.
          </p>
        </div>
      </div>

      {/* Fila superior: Punto de encuentro + Buscador global de CP */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <MapPin className="h-5 w-5 text-primary" />
              Retiro en Punto de Encuentro (Bernal)
            </CardTitle>
            <CardDescription>
              Permite a clientes retirar sin costo en Bernal coordinando por WhatsApp (sin exigir domicilio completo).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <Label htmlFor="pickupEnabled" className="font-medium">
                    Habilitar retiro en punto de encuentro
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Visible como opción $0 en el carrito y en la sección de envíos.
                  </p>
                </div>
                <Switch
                  id="pickupEnabled"
                  checked={pickupEnabled}
                  onCheckedChange={setPickupEnabled}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pickupLabel">Título visible</Label>
                <Input
                  id="pickupLabel"
                  value={pickupLabel}
                  onChange={(e) => setPickupLabel(e.target.value)}
                  placeholder="Retiro en punto de encuentro — Bernal"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pickupDescription">Descripción / instrucciones</Label>
                <Textarea
                  id="pickupDescription"
                  value={pickupDescription}
                  onChange={(e) => setPickupDescription(e.target.value)}
                  rows={2}
                />
              </div>
              <Button type="submit" disabled={isSavingSettings} className="w-full sm:w-auto">
                {isSavingSettings ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Guardar punto de encuentro
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Search className="h-5 w-5 text-primary" />
              Verificador rápido de Código Postal
            </CardTitle>
            <CardDescription>
              Consultá a qué zona pertenece cualquier CP (ej: 1876, B1845, C1425ABC) antes de agregarlo o moverlo.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleLookupCp} className="flex gap-2">
              <Input
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Ingresá un CP (ej. 1845 o B1876)"
              />
              <Button type="submit" variant="secondary" disabled={isLookingUp}>
                {isLookingUp ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Consultar'}
              </Button>
            </form>
            {lookupResult && (
              <Alert variant={lookupResult.valid ? 'default' : 'destructive'}>
                {lookupResult.valid ? (
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
                <AlertTitle>{lookupResult.valid ? 'Resultado' : 'CP inválido'}</AlertTitle>
                <AlertDescription>{lookupResult.message}</AlertDescription>
              </Alert>
            )}

            <Separator />

            <div className="grid grid-cols-2 gap-3 text-sm">
              {zones.map((z) => (
                <div
                  key={z.id}
                  className="rounded-md border p-2.5 flex flex-col justify-between bg-muted/20"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-xs truncate">Zona {z.zoneNumber}</span>
                    <Badge variant={z.isActive ? 'default' : 'secondary'} className="text-[10px]">
                      {z.isActive ? 'Activa' : 'Inactiva'}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {z.pricingMode === 'fixed'
                      ? `Fijo: $${formatPrice(z.basePrice)}`
                      : `$${formatPrice(z.pricePerKg)}/kg (mín. ${z.minWeightKg} kg)`}
                  </div>
                  <div className="text-[11px] text-primary mt-0.5">
                    {z.freeShippingMinAmount === null
                      ? 'Sin envío gratis'
                      : z.freeShippingMinAmount === 0
                      ? 'Gratis sin mínimo'
                      : `Gratis desde $${formatPrice(z.freeShippingMinAmount)}`}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs de edición por zona */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 h-auto gap-1">
          {zones.map((zone) => (
            <TabsTrigger key={zone.id} value={zone.id} className="py-2.5 text-xs sm:text-sm">
              Zona {zone.zoneNumber}
              {!zone.isActive && <span className="ml-1 opacity-60">(Off)</span>}
            </TabsTrigger>
          ))}
        </TabsList>

        {zones.map((zone) => {
          const form = zoneForms[zone.id];
          if (!form) return null;

          const filterStr = (cpFilter[zone.id] || '').trim();
          const filteredCps = filterStr
            ? zone.postalCodes.filter((cp) => String(cp).includes(filterStr))
            : zone.postalCodes;
          const visibleCps = filteredCps.slice(0, MAX_VISIBLE_CPS);

          return (
            <TabsContent key={zone.id} value={zone.id} className="mt-6 space-y-6">
              <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <CardTitle>{zone.name}</CardTitle>
                    <CardDescription>
                      {zone.isDefault
                        ? 'Zona por defecto para todos los códigos postales de Argentina no asignados a otras zonas.'
                        : `${zone.postalCodes.length} códigos postales asignados.`}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-3">
                    <Label htmlFor={`active-${zone.id}`}>Zona activa</Label>
                    <Switch
                      id={`active-${zone.id}`}
                      checked={form.isActive}
                      onCheckedChange={(checked) => updateZoneField(zone.id, 'isActive', checked)}
                    />
                  </div>
                </CardHeader>

                <CardContent className="space-y-6">
                  {/* Nombre y descripción */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Nombre visible de la zona</Label>
                      <Input
                        value={form.name}
                        onChange={(e) => updateZoneField(zone.id, 'name', e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Descripción breve (se muestra en la web)</Label>
                      <Input
                        value={form.description}
                        onChange={(e) => updateZoneField(zone.id, 'description', e.target.value)}
                        placeholder="Ej: Entrega en vehículo propio coordinando horario."
                      />
                    </div>
                  </div>

                  <Separator />

                  {/* Tarifas y envío gratis */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-base flex items-center gap-2">
                      <Truck className="h-4 w-4 text-primary" />
                      Tarifas y Bonificación de Envío Gratis
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <Label>Tipo de tarifa</Label>
                        <Select
                          value={form.pricingMode}
                          onValueChange={(val: ShippingPricingMode) =>
                            updateZoneField(zone.id, 'pricingMode', val)
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="fixed">Tarifa fija (reparto propio)</SelectItem>
                            <SelectItem value="per_kg">Por kilogramo (flete / correo)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {form.pricingMode === 'fixed' ? (
                        <div className="space-y-2">
                          <Label>Precio de envío (ARS)</Label>
                          <Input
                            type="number"
                            min="0"
                            step="100"
                            value={form.basePrice}
                            onChange={(e) => updateZoneField(zone.id, 'basePrice', e.target.value)}
                          />
                        </div>
                      ) : (
                        <>
                          <div className="space-y-2">
                            <Label>Precio por kg (ARS)</Label>
                            <Input
                              type="number"
                              min="0"
                              step="100"
                              value={form.pricePerKg}
                              onChange={(e) =>
                                updateZoneField(zone.id, 'pricePerKg', e.target.value)
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Peso mínimo facturable (kg)</Label>
                            <Input
                              type="number"
                              min="0"
                              step="0.5"
                              value={form.minWeightKg}
                              onChange={(e) =>
                                updateZoneField(zone.id, 'minWeightKg', e.target.value)
                              }
                            />
                          </div>
                        </>
                      )}

                      <div className="space-y-2">
                        <Label>Compra mínima para habilitar envío (ARS)</Label>
                        <Input
                          type="number"
                          min="0"
                          step="500"
                          placeholder="Sin mínimo"
                          value={form.minOrderAmount}
                          onChange={(e) =>
                            updateZoneField(zone.id, 'minOrderAmount', e.target.value)
                          }
                        />
                        <p className="text-[11px] text-muted-foreground">
                          Opcional (ej. mínimo de compra para Zona 1).
                        </p>
                      </div>
                    </div>

                    <div className="rounded-lg border p-4 bg-muted/20 space-y-3">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <Label className="font-medium">
                            Bonificación de envío gratis en esta zona
                          </Label>
                          <p className="text-xs text-muted-foreground">
                            Desactivalo si esta zona nunca tiene envío gratis. Poné 0 para envío siempre gratis.
                          </p>
                        </div>
                        <Switch
                          checked={form.freeShippingEnabled}
                          onCheckedChange={(checked) =>
                            updateZoneField(zone.id, 'freeShippingEnabled', checked)
                          }
                        />
                      </div>
                      {form.freeShippingEnabled && (
                        <div className="max-w-xs space-y-1.5">
                          <Label>Envío gratis a partir de (ARS)</Label>
                          <Input
                            type="number"
                            min="0"
                            step="500"
                            value={form.freeShippingMinAmount}
                            onChange={(e) =>
                              updateZoneField(zone.id, 'freeShippingMinAmount', e.target.value)
                            }
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <Separator />

                  {/* Pesos y límites de caja */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-base flex items-center gap-2">
                      <Scale className="h-4 w-4 text-primary" />
                      Límites de Peso y Dimensiones de Caja
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label>Peso máximo permitido (kg)</Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.5"
                          placeholder="Sin límite"
                          value={form.maxWeightKg}
                          onChange={(e) => updateZoneField(zone.id, 'maxWeightKg', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Si supera el peso máximo</Label>
                        <Select
                          value={form.overweightPolicy}
                          onValueChange={(val: OverweightPolicy) =>
                            updateZoneField(zone.id, 'overweightPolicy', val)
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="block_manual">
                              Derivar a WhatsApp / dividir compra
                            </SelectItem>
                            <SelectItem value="charge_extra">
                              Cobrar recargo por kg adicional
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {form.overweightPolicy === 'charge_extra' && (
                        <div className="space-y-2">
                          <Label>Precio por kg adicional (ARS)</Label>
                          <Input
                            type="number"
                            min="0"
                            step="100"
                            placeholder="Ej: 3000"
                            value={form.extraKgPrice}
                            onChange={(e) =>
                              updateZoneField(zone.id, 'extraKgPrice', e.target.value)
                            }
                          />
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                      <div className="space-y-2">
                        <Label className="flex items-center gap-1">
                          <Box className="h-3.5 w-3.5 text-muted-foreground" />
                          Largo máx. caja (cm)
                        </Label>
                        <Input
                          type="number"
                          min="0"
                          placeholder="Sin límite"
                          value={form.maxPackageLengthCm}
                          onChange={(e) =>
                            updateZoneField(zone.id, 'maxPackageLengthCm', e.target.value)
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="flex items-center gap-1">
                          <Box className="h-3.5 w-3.5 text-muted-foreground" />
                          Ancho máx. caja (cm)
                        </Label>
                        <Input
                          type="number"
                          min="0"
                          placeholder="Sin límite"
                          value={form.maxPackageWidthCm}
                          onChange={(e) =>
                            updateZoneField(zone.id, 'maxPackageWidthCm', e.target.value)
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="flex items-center gap-1">
                          <Box className="h-3.5 w-3.5 text-muted-foreground" />
                          Alto máx. caja (cm)
                        </Label>
                        <Input
                          type="number"
                          min="0"
                          placeholder="Sin límite"
                          value={form.maxPackageHeightCm}
                          onChange={(e) =>
                            updateZoneField(zone.id, 'maxPackageHeightCm', e.target.value)
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Cobertura descriptiva */}
                  <div className="space-y-2">
                    <Label>Cobertura descriptiva (una línea por ítem, visible en la web)</Label>
                    <Textarea
                      rows={4}
                      value={form.coverageText}
                      onChange={(e) => updateZoneField(zone.id, 'coverageText', e.target.value)}
                    />
                  </div>

                  <div className="flex justify-end">
                    <Button onClick={() => handleSaveZone(zone.id)} disabled={isSavingZone}>
                      {isSavingZone ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="mr-2 h-4 w-4" />
                      )}
                      Guardar cambios de Zona {zone.zoneNumber}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Gestor de Códigos Postales */}
              {!zone.isDefault && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">
                      Códigos Postales de {zone.name} ({zone.postalCodes.length})
                    </CardTitle>
                    <CardDescription>
                      Agregá uno o varios códigos postales separados por coma o espacio (ej: 1845, 1856 o B1876).
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        value={newCpsInput[zone.id] || ''}
                        onChange={(e) =>
                          setNewCpsInput((prev) => ({ ...prev, [zone.id]: e.target.value }))
                        }
                        placeholder="Ej: 1845, 1856, 1821"
                        disabled={isUpdatingCps}
                      />
                      <Button
                        type="button"
                        onClick={() => handleAddPostalCodes(zone.id, false)}
                        disabled={isUpdatingCps}
                        className="shrink-0"
                      >
                        {isUpdatingCps ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Plus className="mr-2 h-4 w-4" />
                        )}
                        Agregar CP(s)
                      </Button>
                    </div>

                    {pendingConflicts && pendingConflicts.zoneId === zone.id && (
                      <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Códigos postales ya asignados a otra zona</AlertTitle>
                        <AlertDescription className="space-y-3 mt-2">
                          <ul className="list-disc list-inside text-xs space-y-1">
                            {pendingConflicts.conflicts.map((c) => (
                              <li key={c.postalCode}>
                                <strong>{c.postalCode}</strong> actualmente está en{' '}
                                <strong>{c.existingZoneName}</strong>
                              </li>
                            ))}
                          </ul>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleAddPostalCodes(zone.id, true)}
                              disabled={isUpdatingCps}
                            >
                              <ArrowRightLeft className="mr-2 h-3.5 w-3.5" />
                              Mover a {zone.name}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setPendingConflicts(null)}
                            >
                              Cancelar
                            </Button>
                          </div>
                        </AlertDescription>
                      </Alert>
                    )}

                    <div className="flex items-center gap-2">
                      <Search className="h-4 w-4 text-muted-foreground" />
                      <Input
                        value={cpFilter[zone.id] || ''}
                        onChange={(e) =>
                          setCpFilter((prev) => ({ ...prev, [zone.id]: e.target.value }))
                        }
                        placeholder="Filtrar códigos postales de esta zona..."
                        className="max-w-xs"
                      />
                      <span className="text-xs text-muted-foreground">
                        Mostrando {visibleCps.length} de {filteredCps.length}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {visibleCps.map((cp) => (
                        <Badge
                          key={cp}
                          variant="secondary"
                          className="pl-2.5 pr-1 py-1 flex items-center gap-1 font-mono text-xs"
                        >
                          {cp}
                          <button
                            type="button"
                            onClick={() => handleRemovePostalCode(zone.id, cp)}
                            disabled={isUpdatingCps}
                            className="rounded-full p-0.5 hover:bg-destructive/20 hover:text-destructive transition-colors"
                            aria-label={`Quitar código postal ${cp}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                      {filteredCps.length > MAX_VISIBLE_CPS && (
                        <span className="text-xs text-muted-foreground self-center">
                          ... y {filteredCps.length - MAX_VISIBLE_CPS} más (usá el filtro para buscar uno puntual)
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
