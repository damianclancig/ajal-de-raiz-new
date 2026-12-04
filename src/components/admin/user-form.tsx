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

import React, { useEffect, useState, useTransition } from 'react';
import type { User } from '@/lib/types';
import { useLanguage } from '@/hooks/use-language';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { updateUser } from '@/lib/actions';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../ui/card';
import Link from 'next/link';
import { Textarea } from '../ui/textarea';
import { SearchableCombobox } from '@/components/ui/searchable-combobox';
import {
  ARGENTINA_PROVINCES,
  CABA_NEIGHBORHOODS,
  CABA_PROVINCE_NAME,
  COUNTRIES,
} from '@/data/argentina-geo/provinces';

const PROVINCE_NAMES = ARGENTINA_PROVINCES.map((p) => p.name);

interface UserFormProps {
  user: User;
}

export default function UserForm({ user }: UserFormProps) {
  const { t } = useLanguage();
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const [country, setCountry] = useState(user.address?.country || 'Argentina');
  const [province, setProvince] = useState(user.address?.province || '');
  const [city, setCity] = useState(user.address?.city || '');
  const [neighborhood, setNeighborhood] = useState(user.address?.neighborhood || '');
  const [localities, setLocalities] = useState<string[]>([]);

  const isCaba = province === CABA_PROVINCE_NAME;

  useEffect(() => {
    if (!province) {
      setLocalities([]);
      return;
    }
    if (province === CABA_PROVINCE_NAME) {
      setLocalities(CABA_NEIGHBORHOODS);
      setCity(CABA_PROVINCE_NAME);
      return;
    }
    let cancelled = false;
    fetch(`/api/geo/localities?province=${encodeURIComponent(province)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && Array.isArray(data.items)) setLocalities(data.items);
      })
      .catch(() => {
        if (!cancelled) setLocalities([]);
      });
    return () => {
      cancelled = true;
    };
  }, [province]);

  const handleSubmit = (formData: FormData) => {
    formData.set('country', country || 'Argentina');
    formData.set('province', province);
    formData.set('city', isCaba ? CABA_PROVINCE_NAME : city);
    formData.set('neighborhood', neighborhood);

    startTransition(async () => {
      const result = await updateUser(user.id, formData);

      if (result?.success === false) {
        toast({ title: t('Error_Title'), description: result.message, variant: 'destructive' });
      } else {
        toast({ title: t('User_Updated_Title'), description: t('User_Saved_Desc') });
      }
    });
  };

  return (
    <form action={handleSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>{t('Update_User')}</CardTitle>
          <CardDescription>{user.email}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">{t('Name')}</Label>
                <Input id="name" name="name" defaultValue={user.name} required disabled={isPending} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">{t('Phone_Number')}</Label>
                <Input
                  id="phone"
                  name="phone"
                  defaultValue={user.phone}
                  disabled={isPending}
                  placeholder={t('Phone_Placeholder')}
                />
              </div>
              <div className="flex items-center gap-4 pt-2">
                <Label htmlFor="isAdmin">{t('Admin')}</Label>
                <Switch
                  id="isAdmin"
                  name="isAdmin"
                  defaultChecked={user.isAdmin}
                  disabled={isPending}
                />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-base font-medium">{t('Shipping_Address')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>País</Label>
                  <SearchableCombobox
                    value={country}
                    onChange={setCountry}
                    options={COUNTRIES}
                    disabled={isPending}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="zipCode">{t('Zip_Code')}</Label>
                  <Input
                    id="zipCode"
                    name="zipCode"
                    placeholder={t('Zip_Code_Placeholder')}
                    defaultValue={user.address?.zipCode}
                    disabled={isPending}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>{t('Province')}</Label>
                  <SearchableCombobox
                    value={province}
                    onChange={(val) => {
                      setProvince(val);
                      if (val === CABA_PROVINCE_NAME) {
                        setCity(CABA_PROVINCE_NAME);
                        setNeighborhood('');
                      } else if (city === CABA_PROVINCE_NAME) {
                        setCity('');
                      }
                    }}
                    options={PROVINCE_NAMES}
                    placeholder={t('Province_Placeholder')}
                    disabled={isPending}
                  />
                </div>
                {isCaba ? (
                  <div className="space-y-1.5">
                    <Label>Barrio (CABA)</Label>
                    <SearchableCombobox
                      value={neighborhood}
                      onChange={setNeighborhood}
                      options={CABA_NEIGHBORHOODS}
                      placeholder="Seleccioná barrio"
                      disabled={isPending}
                    />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label>{t('City')}</Label>
                    <SearchableCombobox
                      value={city}
                      onChange={setCity}
                      options={localities}
                      allowCustomValue={true}
                      placeholder={t('City_Placeholder')}
                      disabled={isPending || !province}
                    />
                  </div>
                )}
              </div>

              {!isCaba && (
                <div className="space-y-1.5">
                  <Label htmlFor="neighborhoodInput">Barrio</Label>
                  <Input
                    id="neighborhoodInput"
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="Ej: Bernal Centro"
                    disabled={isPending}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
                <div className="sm:col-span-3 space-y-1.5">
                  <Label htmlFor="street">{t('Street')}</Label>
                  <Input
                    id="street"
                    name="street"
                    placeholder={t('Street_Placeholder')}
                    defaultValue={user.address?.street}
                    disabled={isPending}
                  />
                </div>
                <div className="sm:col-span-1 space-y-1.5">
                  <Label htmlFor="number">{t('Number')}</Label>
                  <Input
                    id="number"
                    name="number"
                    placeholder={t('Number_Placeholder')}
                    defaultValue={user.address?.number}
                    disabled={isPending}
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="floorOrApt">Piso / Depto</Label>
                  <Input
                    id="floorOrApt"
                    name="floorOrApt"
                    placeholder="Ej: 3° B"
                    defaultValue={user.address?.floorOrApt}
                    disabled={isPending}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="betweenStreets">Entre calles</Label>
                <Input
                  id="betweenStreets"
                  name="betweenStreets"
                  placeholder="Ej: Entre Belgrano y San Martín"
                  defaultValue={user.address?.betweenStreets}
                  disabled={isPending}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="instructions">{t('Additional_Instructions')}</Label>
                <Textarea
                  id="instructions"
                  name="instructions"
                  placeholder={t('Placeholder_Instructions')}
                  defaultValue={user.address?.instructions}
                  disabled={isPending}
                />
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Button asChild variant="secondary" disabled={isPending}>
            <Link href="/admin/users">{t('Cancel')}</Link>
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? <Loader2 className="animate-spin" /> : t('Save')}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
