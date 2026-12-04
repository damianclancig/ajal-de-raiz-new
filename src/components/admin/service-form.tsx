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

import { useMemo, useTransition } from 'react';
import type { Service } from '@/lib/types';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createService, updateService } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/use-language';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FieldError } from '@/components/ui/field-error';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Loader2,
  Droplets,
  Leaf,
  Sprout,
  HeartHandshake,
  Cannabis,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const ICON_MAP: Record<string, React.ElementType> = {
  Droplets,
  Leaf,
  Sprout,
  HeartHandshake,
  Cannabis,
  Sparkles,
  Sun,
  Moon,
};

const availableIcons = [
  'Droplets',
  'Leaf',
  'Sprout',
  'HeartHandshake',
  'Cannabis',
  'Sparkles',
  'Sun',
  'Moon',
] as const;

interface ServiceFormProps {
  service?: Service | null;
}

export default function ServiceForm({ service }: ServiceFormProps) {
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const { t } = useLanguage();

  const serviceFormSchema = useMemo(
    () =>
      z.object({
        icon: z.enum(availableIcons),
        title: z
          .string()
          .trim()
          .min(1, t('Field_Required'))
          .min(3, t('Title_Min_Length')),
        description: z
          .string()
          .trim()
          .min(1, t('Field_Required'))
          .min(10, t('Description_Min_Length')),
        price: z.string().trim().min(1, t('Field_Required')),
        details: z.string().optional(),
        note: z.string().optional(),
      }),
    [t]
  );

  type ServiceFormValues = z.infer<typeof serviceFormSchema>;

  const form = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: {
      icon: (service?.icon as (typeof availableIcons)[number]) || 'Sprout',
      title: service?.title || '',
      description: service?.description || '',
      price: service?.price || '',
      details: service?.details.join('\n') || '',
      note: service?.note || '',
    },
  });

  const { errors } = form.formState;

  const errorInputClass = (hasError: boolean) =>
    hasError ? 'border-destructive focus:border-ring focus-visible:border-ring' : '';

  const onSubmit = (data: ServiceFormValues) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined) {
        formData.append(key, value);
      }
    });

    startTransition(async () => {
      const action = service ? updateService.bind(null, service.id) : createService;
      const result = await action(formData);

      if (result?.success === false) {
        toast({ title: t('Error_Title'), description: result.message, variant: 'destructive' });
      } else {
        toast({
          title: service ? t('Service_Updated') : t('Service_Created'),
          description: t('Service_Saved_Success'),
        });
      }
    });
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <Card>
        <CardHeader>
          <CardTitle>{service ? t('Edit_Service') : t('Create_New_Service')}</CardTitle>
          <CardDescription>{t('Service_Form_Description')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">{t('Service_Title')} *</Label>
              <Input
                id="title"
                {...form.register('title')}
                placeholder={t('Ex_Service_Title')}
                disabled={isPending}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? 'service-title-error' : undefined}
                className={cn(errorInputClass(Boolean(errors.title)))}
              />
              <FieldError id="service-title-error" message={errors.title?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="price">{t('Price')} *</Label>
              <Input
                id="price"
                {...form.register('price')}
                placeholder={t('Ex_Service_Price')}
                disabled={isPending}
                aria-invalid={Boolean(errors.price)}
                aria-describedby={errors.price ? 'service-price-error' : undefined}
                className={cn(errorInputClass(Boolean(errors.price)))}
              />
              <FieldError id="service-price-error" message={errors.price?.message} />
            </div>

            <div className="space-y-2">
              <Label>{t('Icon')} *</Label>
              <Select
                onValueChange={(val) =>
                  form.setValue('icon', val as (typeof availableIcons)[number], {
                    shouldValidate: true,
                  })
                }
                defaultValue={form.getValues('icon')}
              >
                <SelectTrigger disabled={isPending}>
                  <SelectValue placeholder={t('Select_an_icon')} />
                </SelectTrigger>
                <SelectContent>
                  {availableIcons.map((iconName) => {
                    const IconComponent = ICON_MAP[iconName];
                    return (
                      <SelectItem key={iconName} value={iconName}>
                        <div className="flex items-center gap-2">
                          <IconComponent className="h-4 w-4" />
                          <span>{iconName}</span>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">{t('Short_Description')} *</Label>
            <Input
              id="description"
              {...form.register('description')}
              placeholder={t('Short_Description_Placeholder')}
              disabled={isPending}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? 'service-description-error' : undefined}
              className={cn(errorInputClass(Boolean(errors.description)))}
            />
            <FieldError id="service-description-error" message={errors.description?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="details">{t('Details_Checklist')}</Label>
            <Textarea
              id="details"
              {...form.register('details')}
              placeholder={t('Details_Placeholder')}
              rows={5}
              disabled={isPending}
            />
            <p className="text-xs text-muted-foreground">{t('Details_Helper_Text')}</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="note">{t('Additional_Note_Optional')}</Label>
            <Input
              id="note"
              {...form.register('note')}
              placeholder={t('Ex_Additional_Note')}
              disabled={isPending}
            />
          </div>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Button variant="secondary" asChild disabled={isPending}>
            <Link href="/admin/services">{t('Cancel')}</Link>
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t('Save_Service')}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
