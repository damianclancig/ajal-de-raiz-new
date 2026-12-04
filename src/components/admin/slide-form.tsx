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

import React, { useState, useTransition } from 'react';
import type { HeroSlide } from '@/lib/types';
import { useLanguage } from '@/hooks/use-language';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FieldError } from '@/components/ui/field-error';
import { Loader2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { createSlide, updateSlide } from '@/lib/actions';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../ui/card';
import Link from 'next/link';
import SingleImageUploader from './single-image-uploader';

const UPLOAD_FOLDER = 'ajal-de-raiz/Novedades';

interface SlideFormProps {
  slide?: HeroSlide | null;
}

export default function SlideForm({ slide }: SlideFormProps) {
  const { t } = useLanguage();
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const [imageError, setImageError] = useState<string | undefined>(undefined);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const image = String(formData.get('image') || '').trim();

    if (!image) {
      setImageError(t('Slide_Image_Required'));
      return;
    }

    setImageError(undefined);

    startTransition(async () => {
      const action = slide ? updateSlide.bind(null, slide.id) : createSlide;
      const result = await action(formData);

      if (result?.success === false) {
        toast({ title: t('Error_Title'), description: result.message, variant: 'destructive' });
      } else {
        toast({
          title: slide ? t('Slide_Updated_Title') : t('Slide_Created_Title'),
          description: t('Slide_Saved_Desc'),
        });
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Card>
        <CardHeader>
          <CardTitle>{slide ? t('Update_Slide') : t('Create_Slide')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="headline">{t('Headline')}</Label>
              <Input id="headline" name="headline" defaultValue={slide?.headline || ''} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="subtext">{t('Subtext')}</Label>
              <Textarea id="subtext" name="subtext" defaultValue={slide?.subtext || ''} rows={4} />
              <p className="text-xs text-muted-foreground pt-1">
                {t('Slide_Format_Hint')}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="buttonLink">{t('Slide_Button_Link_Optional')}</Label>
              <Input
                id="buttonLink"
                name="buttonLink"
                defaultValue={slide?.buttonLink || ''}
                placeholder="/products/nombre-del-producto"
              />
              <p className="text-xs text-muted-foreground pt-1">
                {t('Slide_Button_Link_Hint')}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="state">{t('State')}</Label>
              <Select name="state" defaultValue={slide?.state || 'habilitado'}>
                <SelectTrigger>
                  <SelectValue placeholder={t('Select_a_state')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="habilitado">{t('habilitado')}</SelectItem>
                  <SelectItem value="deshabilitado">{t('deshabilitado')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="image">{t('Image')} *</Label>
            <div className="max-w-sm mx-auto">
              <SingleImageUploader
                name="image"
                defaultValue={slide?.image}
                folder={UPLOAD_FOLDER}
                hasError={Boolean(imageError)}
                onChange={(url) => {
                  if (url.trim()) {
                    setImageError(undefined);
                  }
                }}
              />
              <FieldError message={imageError} className="justify-center" />
              <p className="text-xs text-muted-foreground pt-2 text-center">
                {t('Slide_Image_Resolution_Hint')}
              </p>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex justify-end gap-2">
          <Button asChild variant="secondary" disabled={isPending}>
            <Link href="/admin/slides">{t('Cancel')}</Link>
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? <Loader2 className="animate-spin" /> : t('Save')}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
