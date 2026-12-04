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

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, Sparkles } from 'lucide-react';
import { Textarea } from '../ui/textarea';
import type { User } from '@/lib/types';
import { Separator } from '../ui/separator';
import { CardContent, CardFooter } from '../ui/card';
import PhoneNumberInput from './phone-number-input';
import { updateUserProfile } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { SearchableCombobox } from '@/components/ui/searchable-combobox';
import {
  ARGENTINA_PROVINCES,
  CABA_NEIGHBORHOODS,
  CABA_PROVINCE_NAME,
  COUNTRIES,
} from '@/data/argentina-geo/provinces';

const PROVINCE_NAMES = ARGENTINA_PROVINCES.map((p) => p.name);

const buildProfileSchema = (requireAddress: boolean, requirePhone: boolean) =>
  z
    .object({
      name: z.string().trim().min(2, 'El nombre completo es obligatorio.'),
      phone: z.string().trim().optional(),
      countryCode: z.string().optional(),
      country: z.string().trim().optional(),
      zipCode: z.string().trim().optional(),
      province: z.string().trim().optional(),
      city: z.string().trim().optional(),
      neighborhood: z.string().trim().optional(),
      street: z.string().trim().optional(),
      number: z.string().trim().optional(),
      floorOrApt: z.string().trim().optional(),
      betweenStreets: z.string().trim().optional(),
      instructions: z.string().trim().optional(),
    })
    .superRefine((data, ctx) => {
      if (requirePhone && (!data.phone || data.phone.replace(/\D/g, '').length < 6)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'El teléfono / WhatsApp es obligatorio para coordinar la entrega.',
          path: ['phone'],
        });
      }

      const addressFields = [
        data.zipCode,
        data.province,
        data.city,
        data.neighborhood,
        data.street,
        data.number,
        data.betweenStreets,
      ];
      const hasAnyAddressField = addressFields.some((f) => Boolean(f && f.trim().length > 0));

      if (requireAddress || hasAnyAddressField) {
        if (!data.country) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'El país es obligatorio.',
            path: ['country'],
          });
        }
        if (!data.zipCode || !/^[A-Z]?\d{4}[A-Z]{0,3}$/i.test(data.zipCode.replace(/\s+/g, ''))) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Ingresá un código postal argentino válido (ej. 1876 o B1876).',
            path: ['zipCode'],
          });
        }
        if (!data.province) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Seleccioná una provincia.',
            path: ['province'],
          });
        }
        if (!data.city) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Seleccioná o escribí una ciudad/localidad.',
            path: ['city'],
          });
        }
        if (!data.neighborhood) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message:
              data.province === CABA_PROVINCE_NAME
                ? 'Seleccioná un barrio de CABA.'
                : 'El barrio es obligatorio.',
            path: ['neighborhood'],
          });
        }
        if (!data.street) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'La calle es obligatoria.',
            path: ['street'],
          });
        }
        if (!data.number) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'La altura/número es obligatoria.',
            path: ['number'],
          });
        }
        if (!data.betweenStreets) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Indicá entre qué calles se encuentra la dirección.',
            path: ['betweenStreets'],
          });
        }
      }
    });

type ProfileFormValues = z.infer<ReturnType<typeof buildProfileSchema>>;

interface CompleteProfileFormProps {
  user: User | null;
  isSubmitting: boolean;
  onSuccess: (savedZipCode?: string) => void;
  requireAddress?: boolean;
  requirePhone?: boolean;
  hideAddressSection?: boolean;
}

export default function CompleteProfileForm({
  user,
  isSubmitting,
  onSuccess,
  requireAddress = false,
  requirePhone = false,
  hideAddressSection = false,
}: CompleteProfileFormProps) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [localities, setLocalities] = useState<string[]>([]);
  const [suggestedCities, setSuggestedCities] = useState<string[]>([]);
  const [isLoadingLocalities, setIsLoadingLocalities] = useState(false);
  const [isLookingUpCp, setIsLookingUpCp] = useState(false);
  const [cpDetectedInfo, setCpDetectedInfo] = useState<string>('');
  const lastLookedUpCpRef = useRef<string>(user?.address?.zipCode || '');

  const parsePhoneNumber = (fullNumber?: string) => {
    if (!fullNumber) return { countryCode: '54', number: '' };
    if (fullNumber.startsWith('54')) return { countryCode: '54', number: fullNumber.substring(2) };
    if (fullNumber.startsWith('51')) return { countryCode: '51', number: fullNumber.substring(2) };
    if (fullNumber.startsWith('52')) return { countryCode: '52', number: fullNumber.substring(2) };
    return { countryCode: '54', number: fullNumber };
  };

  const { countryCode, number: initialNumber } = parsePhoneNumber(user?.phone);

  const schema = useMemo(
    () => buildProfileSchema(requireAddress && !hideAddressSection, requirePhone || requireAddress),
    [requireAddress, requirePhone, hideAddressSection]
  );

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user?.name || '',
      countryCode: countryCode,
      phone: initialNumber,
      country: user?.address?.country || 'Argentina',
      zipCode: user?.address?.zipCode || '',
      province: user?.address?.province || '',
      city: user?.address?.city || '',
      neighborhood: user?.address?.neighborhood || '',
      street: user?.address?.street || '',
      number: user?.address?.number || '',
      floorOrApt: user?.address?.floorOrApt || '',
      betweenStreets: user?.address?.betweenStreets || '',
      instructions: user?.address?.instructions || '',
    },
  });

  const selectedProvince = form.watch('province') || '';
  const watchedZipCode = form.watch('zipCode') || '';
  const isCaba = selectedProvince === CABA_PROVINCE_NAME;

  // Cargar localidades de la provincia seleccionada desde Route Handler local
  useEffect(() => {
    if (hideAddressSection || !selectedProvince) {
      setLocalities([]);
      return;
    }

    if (selectedProvince === CABA_PROVINCE_NAME) {
      setLocalities(CABA_NEIGHBORHOODS);
      if (form.getValues('city') !== CABA_PROVINCE_NAME) {
        form.setValue('city', CABA_PROVINCE_NAME, { shouldValidate: true });
      }
      return;
    }

    let cancelled = false;
    setIsLoadingLocalities(true);
    fetch(`/api/geo/localities?province=${encodeURIComponent(selectedProvince)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && Array.isArray(data.items)) {
          setLocalities(data.items);
        }
      })
      .catch(() => {
        if (!cancelled) setLocalities([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingLocalities(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedProvince, hideAddressSection, form]);

  // Optimización: al ingresar Código Postal primero, sugiere/autocompleta Provincia y Ciudad
  useEffect(() => {
    if (hideAddressSection) return;
    const cleaned = watchedZipCode.trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z]?\d{4}[A-Z]{0,3}$/.test(cleaned)) {
      setCpDetectedInfo('');
      return;
    }
    if (cleaned === lastLookedUpCpRef.current) return;

    const timer = setTimeout(async () => {
      setIsLookingUpCp(true);
      try {
        const res = await fetch(`/api/geo/postal-code?cp=${encodeURIComponent(cleaned)}`);
        const data = await res.json();
        lastLookedUpCpRef.current = cleaned;

        if (data.valid && data.province) {
          form.setValue('province', data.province, { shouldValidate: true });

          if (data.isCaba) {
            form.setValue('city', CABA_PROVINCE_NAME, { shouldValidate: true });
            setSuggestedCities([]);
            setCpDetectedInfo(`Detectado: ${CABA_PROVINCE_NAME}. Elegí tu barrio.`);
          } else if (Array.isArray(data.suggestedCities) && data.suggestedCities.length > 0) {
            setSuggestedCities(data.suggestedCities);
            if (data.suggestedCities.length === 1) {
              form.setValue('city', data.suggestedCities[0], { shouldValidate: true });
              setCpDetectedInfo(`Autocompletado: ${data.suggestedCities[0]}, ${data.province}.`);
            } else {
              // Si la ciudad actual no coincide con ninguna sugerida, preseleccionar la primera y avisar
              const currentCity = form.getValues('city');
              if (!data.suggestedCities.includes(currentCity || '')) {
                form.setValue('city', data.suggestedCities[0], { shouldValidate: true });
              }
              setCpDetectedInfo(
                `Detectado: ${data.province} (${data.suggestedCities.join(' / ')}). Verificá tu localidad.`
              );
            }
          } else {
            setSuggestedCities([]);
            setCpDetectedInfo(`Provincia detectada: ${data.province}. Seleccioná tu localidad.`);
          }
        } else {
          setCpDetectedInfo('');
          setSuggestedCities([]);
        }
      } catch {
        setCpDetectedInfo('');
      } finally {
        setIsLookingUpCp(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [watchedZipCode, hideAddressSection, form]);

  const onSubmit = (values: ProfileFormValues) => {
    startTransition(async () => {
      const formData = new FormData();
      const fullPhoneNumber =
        values.countryCode && values.phone ? `${values.countryCode}${values.phone}` : '';

      Object.keys(values).forEach((key) => {
        const formKey = key as keyof ProfileFormValues;
        if (formKey === 'phone' || formKey === 'countryCode') return;
        const value = values[formKey];
        if (value !== undefined && value !== null) {
          formData.append(key, String(value));
        }
      });

      formData.append('phone', fullPhoneNumber);

      const res = await updateUserProfile(formData);
      if (res.success) {
        onSuccess(values.zipCode);
      } else {
        toast({
          title: 'Error',
          description: res.message || 'No se pudieron guardar los datos.',
          variant: 'destructive',
        });
      }
    });
  };

  const disabled = isSubmitting || isPending;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <CardContent className="p-4 sm:p-6">
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre Completo *</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej: María González" {...field} disabled={disabled} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phone"
                render={() => <PhoneNumberInput form={form} disabled={disabled} />}
              />
            </div>

            {!hideAddressSection && (
              <>
                <Separator />

                <div className="space-y-4">
                  <div>
                    <h3 className="text-base font-medium">
                      Dirección de Envío {requireAddress ? '(Obligatoria)' : '(Opcional)'}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Ingresá primero tu Código Postal para autocompletar Provincia y sugerir tu localidad.
                    </p>
                  </div>

                  {/* Paso 1: País + Código Postal */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="country"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>País {requireAddress && '*'}</FormLabel>
                          <FormControl>
                            <SearchableCombobox
                              value={field.value || 'Argentina'}
                              onChange={field.onChange}
                              options={COUNTRIES}
                              placeholder="Seleccioná el país"
                              searchPlaceholder="Filtrar país..."
                              disabled={disabled}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="zipCode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center justify-between">
                            <span>Código Postal {requireAddress && '*'}</span>
                            {isLookingUpCp && (
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <Loader2 className="h-3 w-3 animate-spin" /> Buscando...
                              </span>
                            )}
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Ej: 1876 o B1876"
                              {...field}
                              disabled={disabled}
                              value={field.value ?? ''}
                            />
                          </FormControl>
                          {cpDetectedInfo && (
                            <FormDescription className="text-xs text-primary flex items-center gap-1">
                              <Sparkles className="h-3 w-3 shrink-0" />
                              {cpDetectedInfo}
                            </FormDescription>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Paso 2: Provincia + Ciudad/Barrio */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="province"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Provincia {requireAddress && '*'}</FormLabel>
                          <FormControl>
                            <SearchableCombobox
                              value={field.value || ''}
                              onChange={(newProvince) => {
                                field.onChange(newProvince);
                                setSuggestedCities([]);
                                if (newProvince === CABA_PROVINCE_NAME) {
                                  form.setValue('city', CABA_PROVINCE_NAME, {
                                    shouldValidate: true,
                                  });
                                  form.setValue('neighborhood', '');
                                } else {
                                  if (form.getValues('city') === CABA_PROVINCE_NAME) {
                                    form.setValue('city', '');
                                  }
                                }
                              }}
                              options={PROVINCE_NAMES}
                              placeholder="Seleccioná provincia (24 jurisdicciones)"
                              searchPlaceholder="Escribí para filtrar provincia..."
                              disabled={disabled}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {isCaba ? (
                      <FormField
                        control={form.control}
                        name="neighborhood"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Barrio (CABA) {requireAddress && '*'}</FormLabel>
                            <FormControl>
                              <SearchableCombobox
                                value={field.value || ''}
                                onChange={field.onChange}
                                options={CABA_NEIGHBORHOODS}
                                placeholder="Seleccioná un barrio de CABA"
                                searchPlaceholder="Escribí para filtrar barrio..."
                                disabled={disabled}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    ) : (
                      <FormField
                        control={form.control}
                        name="city"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              Ciudad / Localidad {requireAddress && '*'}
                            </FormLabel>
                            <FormControl>
                              <SearchableCombobox
                                value={field.value || ''}
                                onChange={field.onChange}
                                options={localities}
                                suggestedOptions={suggestedCities}
                                placeholder={
                                  !selectedProvince
                                    ? 'Primero elegí una provincia'
                                    : isLoadingLocalities
                                    ? 'Cargando localidades...'
                                    : 'Seleccioná o escribí localidad'
                                }
                                searchPlaceholder="Filtrar o escribir localidad..."
                                allowCustomValue={true}
                                disabled={disabled || !selectedProvince}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </div>

                  {!isCaba && (
                    <FormField
                      control={form.control}
                      name="neighborhood"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Barrio {requireAddress && '*'}</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Ej: Bernal Centro, Villa Argentina..."
                              {...field}
                              disabled={disabled}
                              value={field.value ?? ''}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {/* Paso 3: Calle, Altura, Piso/Depto, Entre Calles */}
                  <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
                    <FormField
                      control={form.control}
                      name="street"
                      render={({ field }) => (
                        <FormItem className="sm:col-span-3">
                          <FormLabel>Calle {requireAddress && '*'}</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Ej: 9 de Julio"
                              {...field}
                              disabled={disabled}
                              value={field.value ?? ''}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="number"
                      render={({ field }) => (
                        <FormItem className="sm:col-span-1">
                          <FormLabel>Altura {requireAddress && '*'}</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Ej: 150"
                              {...field}
                              disabled={disabled}
                              value={field.value ?? ''}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="floorOrApt"
                      render={({ field }) => (
                        <FormItem className="sm:col-span-2">
                          <FormLabel>Piso / Depto (Opcional)</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Ej: 3° B / Casa 2"
                              {...field}
                              disabled={disabled}
                              value={field.value ?? ''}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="betweenStreets"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Entre calles {requireAddress && '*'}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Ej: Entre Belgrano y San Martín"
                            {...field}
                            disabled={disabled}
                            value={field.value ?? ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="instructions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Indicaciones Adicionales (Opcional)</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Ej: Timbre roto, llamar al llegar. Portón verde."
                            {...field}
                            disabled={disabled}
                            value={field.value ?? ''}
                            rows={2}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex justify-end bg-muted/30 p-4 border-t">
          <Button type="submit" disabled={disabled}>
            {disabled && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Guardar Cambios
          </Button>
        </CardFooter>
      </form>
    </Form>
  );
}
