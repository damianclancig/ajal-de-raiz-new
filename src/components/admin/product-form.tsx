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

import React, { useTransition, useState, useRef } from 'react';
import type { Product } from '@/lib/types';
import { useLanguage } from '@/hooks/use-language';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FieldError } from '@/components/ui/field-error';
import { Loader2, Trash2, AlertTriangle, Droplets, Sun, Sprout } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import MultiMediaUploader from './image-uploader';
import { createProduct, updateProduct, physicallyDeleteProduct } from '@/lib/actions';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../ui/card';
import { Separator } from '@/components/ui/separator';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface ProductFormProps {
  product?: Product | null;
  categories: string[];
}

type RequiredField =
  | 'name'
  | 'description'
  | 'category'
  | 'price'
  | 'countInStock'
  | 'weightGrams'
  | 'lengthCm'
  | 'widthCm'
  | 'heightCm';

type FieldErrors = Partial<Record<RequiredField, string>>;

const FIELD_ORDER: RequiredField[] = [
  'name',
  'description',
  'category',
  'price',
  'countInStock',
  'weightGrams',
  'lengthCm',
  'widthCm',
  'heightCm',
];

const FIELD_ELEMENT_ID: Record<RequiredField, string> = {
  name: 'name',
  description: 'description',
  category: 'category',
  price: 'formattedPrice',
  countInStock: 'countInStock',
  weightGrams: 'weightGrams',
  lengthCm: 'lengthCm',
  widthCm: 'widthCm',
  heightCm: 'heightCm',
};

export default function ProductForm({ product, categories }: ProductFormProps) {
  const { t, language } = useLanguage();
  const [isPending, startTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const careRef = useRef<HTMLTextAreaElement>(null);

  const insertCarePrefix = (symbol: '*' | '-' | '+') => {
    const el = careRef.current;
    if (!el) return;
    const current = el.value;
    const prefix = current.length === 0 || current.endsWith('\n') ? `${symbol} ` : `\n${symbol} `;
    el.value = `${current}${prefix}`;
    el.focus();
    const len = el.value.length;
    el.setSelectionRange(len, len);
  };

  const initialPrice = product?.price ?? 0;
  const initialOldPrice = product?.oldPrice ?? 0;
  const [rawPrice, setRawPrice] = useState(Math.round(initialPrice * 100).toString());
  const [rawOldPrice, setRawOldPrice] = useState(Math.round(initialOldPrice * 100).toString());
  const [weightGramsInput, setWeightGramsInput] = useState<string>(
    product?.weightGrams && product.weightGrams > 0 ? String(product.weightGrams) : ''
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');

  const getLocale = () => {
    switch (language) {
      case 'en':
        return 'en-US';
      case 'pt':
        return 'pt-BR';
      case 'es':
      default:
        return 'es-AR';
    }
  };

  const formatPrice = (value: string) => {
    const locale = getLocale();
    const numericValue = parseFloat(value) / 100;

    if (isNaN(numericValue)) {
      return new Intl.NumberFormat(locale, {
        minimumFractionDigits: 2,
      }).format(0);
    }

    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numericValue);
  };

  const validateSingleField = (field: RequiredField, rawValue: string): string | undefined => {
    const trimmed = rawValue.trim();

    if (field === 'name' || field === 'description' || field === 'category') {
      return trimmed.length === 0 ? t('Field_Required') : undefined;
    }

    if (field === 'price') {
      const numeric = parseFloat(rawValue);
      if (isNaN(numeric) || numeric <= 0) {
        return t('Field_Required');
      }
      return undefined;
    }

    if (field === 'countInStock') {
      if (trimmed.length === 0) return t('Field_Required');
      const numeric = Number(trimmed);
      if (isNaN(numeric) || numeric < 0 || !Number.isInteger(numeric)) {
        return t('Field_Must_Be_Zero_Or_Greater');
      }
      return undefined;
    }

    // weightGrams, lengthCm, widthCm, heightCm
    if (trimmed.length === 0) return t('Field_Required');
    const numeric = Number(trimmed);
    if (isNaN(numeric) || numeric <= 0) {
      return t('Field_Must_Be_Greater_Than_Zero');
    }
    return undefined;
  };

  const setFieldError = (field: RequiredField, errorMsg: string | undefined) => {
    setErrors((prev) => {
      if (errorMsg) {
        if (prev[field] === errorMsg) return prev;
        return { ...prev, [field]: errorMsg };
      }
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleFieldChange = (field: RequiredField, value: string) => {
    if (errors[field] || hasSubmitted) {
      const err = validateSingleField(field, value);
      // En escritura, si ya es válido limpiamos el error inmediatamente
      if (!err) {
        setFieldError(field, undefined);
      }
    }
  };

  const handleFieldBlur = (field: RequiredField, value: string) => {
    if (hasSubmitted || errors[field]) {
      setFieldError(field, validateSingleField(field, value));
    }
  };

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>, isOldPrice = false) => {
    const digits = e.target.value.replace(/[^\d]/g, '') || '0';
    if (isOldPrice) {
      setRawOldPrice(digits);
    } else {
      setRawPrice(digits);
      handleFieldChange('price', (parseFloat(digits) / 100).toString());
    }
  };

  const handlePriceClick = (e: React.MouseEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const length = input.value.length;
    input.setSelectionRange(length, length);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const formData = new FormData(formEl);

    const numericPrice = parseFloat(rawPrice) / 100;
    formData.set('price', numericPrice.toString());

    const numericOldPrice = parseFloat(rawOldPrice) / 100;
    formData.set('oldPrice', numericOldPrice.toString());

    setHasSubmitted(true);

    const nextErrors: FieldErrors = {};
    for (const field of FIELD_ORDER) {
      const val = field === 'price' ? numericPrice.toString() : String(formData.get(field) ?? '');
      const err = validateSingleField(field, val);
      if (err) {
        nextErrors[field] = err;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstInvalidField = FIELD_ORDER.find((f) => Boolean(nextErrors[f]));
      if (firstInvalidField && formRef.current) {
        const el = formRef.current.querySelector<HTMLElement>(
          `#${FIELD_ELEMENT_ID[firstInvalidField]}`
        );
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.focus({ preventScroll: true });
        }
      }
      return;
    }

    setErrors({});

    startTransition(async () => {
      const action = product ? updateProduct.bind(null, product.id) : createProduct;
      const result = await action(formData);

      if (result?.success === false) {
        toast({ title: t('Error_Title'), description: result.message, variant: 'destructive' });
      } else {
        toast({
          title: product ? t('Product_Updated_Title') : t('Product_Created_Title'),
          description: t('Product_Saved_Desc'),
        });
      }
    });
  };

  const handleDelete = () => {
    if (!product) return;

    startDeleteTransition(async () => {
      const result = await physicallyDeleteProduct(product.id);
      if (result.success) {
        toast({
          title: t('Product_Deleted_Permanently_Title'),
          description: t('Product_Deleted_Permanently_Desc'),
        });
      } else {
        toast({
          title: t('Error_Title'),
          description: result.message,
          variant: 'destructive',
        });
      }
    });
  };

  const errorInputClass = (field: RequiredField) =>
    errors[field] ? 'border-destructive focus:border-ring focus-visible:border-ring' : '';

  return (
    <div className="space-y-6">
      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <Card>
          <CardHeader>
            <CardTitle>{product ? t('Update_Product') : t('Create_Product')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">{t('Product_Name')} *</Label>
                  <Input
                    id="name"
                    name="name"
                    defaultValue={product?.name || ''}
                    onChange={(e) => handleFieldChange('name', e.target.value)}
                    onBlur={(e) => handleFieldBlur('name', e.target.value)}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'name-error' : undefined}
                    className={cn(errorInputClass('name'))}
                  />
                  <FieldError id="name-error" message={errors.name} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">{t('Product_Description')} *</Label>
                  <Textarea
                    id="description"
                    name="description"
                    defaultValue={product?.description || ''}
                    rows={5}
                    onChange={(e) => handleFieldChange('description', e.target.value)}
                    onBlur={(e) => handleFieldBlur('description', e.target.value)}
                    aria-invalid={Boolean(errors.description)}
                    aria-describedby={errors.description ? 'description-error' : undefined}
                    className={cn(errorInputClass('description'))}
                  />
                  <FieldError id="description-error" message={errors.description} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="care">{t('Product_Care')}</Label>
                  <Textarea
                    ref={careRef}
                    id="care"
                    name="care"
                    defaultValue={product?.care || ''}
                    placeholder={t('Care_Placeholder')}
                    rows={5}
                  />
                  <div className="rounded-md bg-muted/40 border px-3 py-2 space-y-2">
                    <p className="text-xs text-muted-foreground">
                      {t('Use_symbols_for_bullets')}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => insertCarePrefix('*')}
                        className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 hover:border-primary hover:text-primary transition-colors"
                      >
                        <kbd className="font-mono font-semibold text-foreground">*</kbd>
                        <span className="text-muted-foreground">→</span>
                        <Sprout className="h-3.5 w-3.5 text-primary" />
                        <span>{t('Care_General')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => insertCarePrefix('-')}
                        className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 hover:border-primary hover:text-primary transition-colors"
                      >
                        <kbd className="font-mono font-semibold text-foreground">-</kbd>
                        <span className="text-muted-foreground">→</span>
                        <Droplets className="h-3.5 w-3.5 text-primary" />
                        <span>{t('Care_Watering')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => insertCarePrefix('+')}
                        className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 hover:border-primary hover:text-primary transition-colors"
                      >
                        <kbd className="font-mono font-semibold text-foreground">+</kbd>
                        <span className="text-muted-foreground">→</span>
                        <Sun className="h-3.5 w-3.5 text-primary" />
                        <span>{t('Care_Light')}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="images">{t('Images_and_Videos')}</Label>
                <MultiMediaUploader name="images" defaultValues={product?.images || []} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category">{t('Category')} *</Label>
                <Input
                  id="category"
                  name="category"
                  defaultValue={product?.category || ''}
                  list="category-list"
                  onChange={(e) => handleFieldChange('category', e.target.value)}
                  onBlur={(e) => handleFieldBlur('category', e.target.value)}
                  aria-invalid={Boolean(errors.category)}
                  aria-describedby={errors.category ? 'category-error' : undefined}
                  className={cn(errorInputClass('category'))}
                />
                <datalist id="category-list">
                  {categories
                    .filter((cat) => cat !== 'All')
                    .map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                </datalist>
                <FieldError id="category-error" message={errors.category} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="brand">{t('Brand')}</Label>
                <Input id="brand" name="brand" defaultValue={product?.brand || ''} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="formattedOldPrice">{t('Old_Price_Optional')}</Label>
                <Input
                  id="formattedOldPrice"
                  value={formatPrice(rawOldPrice)}
                  onChange={(e) => handlePriceChange(e, true)}
                  onClick={handlePriceClick}
                  inputMode="numeric"
                  className="text-right"
                />
                <input type="hidden" name="oldPrice" value={parseFloat(rawOldPrice) / 100} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="formattedPrice">{t('Price')} *</Label>
                <Input
                  id="formattedPrice"
                  value={formatPrice(rawPrice)}
                  onChange={(e) => handlePriceChange(e)}
                  onClick={handlePriceClick}
                  onBlur={() => handleFieldBlur('price', (parseFloat(rawPrice) / 100).toString())}
                  inputMode="numeric"
                  aria-invalid={Boolean(errors.price)}
                  aria-describedby={errors.price ? 'price-error' : undefined}
                  className={cn('text-right', errorInputClass('price'))}
                />
                <input type="hidden" name="price" value={parseFloat(rawPrice) / 100} />
                <FieldError id="price-error" message={errors.price} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="countInStock">{t('Stock')} *</Label>
                <Input
                  id="countInStock"
                  name="countInStock"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="Ej: 10"
                  defaultValue={product ? String(product.countInStock) : ''}
                  onChange={(e) => handleFieldChange('countInStock', e.target.value)}
                  onBlur={(e) => handleFieldBlur('countInStock', e.target.value)}
                  aria-invalid={Boolean(errors.countInStock)}
                  aria-describedby={errors.countInStock ? 'stock-error' : undefined}
                  className={cn(errorInputClass('countInStock'))}
                />
                <FieldError id="stock-error" message={errors.countInStock} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="state">{t('State')}</Label>
                <Select name="state" defaultValue={product?.state || 'activo'}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('Select_a_state')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="activo">{t('activo')}</SelectItem>
                    <SelectItem value="inactivo">{t('inactivo')}</SelectItem>
                    <SelectItem value="vendido">{t('vendido')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-base font-semibold">
                  Logística: Peso y Dimensiones (Obligatorio)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Necesarios para calcular el costo de envío por peso y validar los límites de caja por zona.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <div className="flex h-5 items-center justify-between gap-2">
                    <Label htmlFor="weightGrams">Peso (gramos) *</Label>
                    {Number(weightGramsInput) > 0 && (
                      <span className="text-xs leading-none text-muted-foreground">
                        {(Number(weightGramsInput) / 1000).toFixed(2)} kg
                      </span>
                    )}
                  </div>
                  <Input
                    id="weightGrams"
                    name="weightGrams"
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Ej: 1500"
                    value={weightGramsInput}
                    onChange={(e) => {
                      setWeightGramsInput(e.target.value);
                      handleFieldChange('weightGrams', e.target.value);
                    }}
                    onBlur={(e) => handleFieldBlur('weightGrams', e.target.value)}
                    aria-invalid={Boolean(errors.weightGrams)}
                    aria-describedby={errors.weightGrams ? 'weightGrams-error' : undefined}
                    className={cn(errorInputClass('weightGrams'))}
                  />
                  <FieldError id="weightGrams-error" message={errors.weightGrams} />
                </div>

                <div className="space-y-2">
                  <div className="flex h-5 items-center">
                    <Label htmlFor="lengthCm">Largo (cm) *</Label>
                  </div>
                  <Input
                    id="lengthCm"
                    name="lengthCm"
                    type="number"
                    min="1"
                    step="0.5"
                    placeholder="Ej: 25"
                    defaultValue={
                      product?.dimensions?.lengthCm && product.dimensions.lengthCm > 0
                        ? product.dimensions.lengthCm
                        : ''
                    }
                    onChange={(e) => handleFieldChange('lengthCm', e.target.value)}
                    onBlur={(e) => handleFieldBlur('lengthCm', e.target.value)}
                    aria-invalid={Boolean(errors.lengthCm)}
                    aria-describedby={errors.lengthCm ? 'lengthCm-error' : undefined}
                    className={cn(errorInputClass('lengthCm'))}
                  />
                  <FieldError id="lengthCm-error" message={errors.lengthCm} />
                </div>

                <div className="space-y-2">
                  <div className="flex h-5 items-center">
                    <Label htmlFor="widthCm">Ancho (cm) *</Label>
                  </div>
                  <Input
                    id="widthCm"
                    name="widthCm"
                    type="number"
                    min="1"
                    step="0.5"
                    placeholder="Ej: 25"
                    defaultValue={
                      product?.dimensions?.widthCm && product.dimensions.widthCm > 0
                        ? product.dimensions.widthCm
                        : ''
                    }
                    onChange={(e) => handleFieldChange('widthCm', e.target.value)}
                    onBlur={(e) => handleFieldBlur('widthCm', e.target.value)}
                    aria-invalid={Boolean(errors.widthCm)}
                    aria-describedby={errors.widthCm ? 'widthCm-error' : undefined}
                    className={cn(errorInputClass('widthCm'))}
                  />
                  <FieldError id="widthCm-error" message={errors.widthCm} />
                </div>

                <div className="space-y-2">
                  <div className="flex h-5 items-center">
                    <Label htmlFor="heightCm">Alto (cm) *</Label>
                  </div>
                  <Input
                    id="heightCm"
                    name="heightCm"
                    type="number"
                    min="1"
                    step="0.5"
                    placeholder="Ej: 35"
                    defaultValue={
                      product?.dimensions?.heightCm && product.dimensions.heightCm > 0
                        ? product.dimensions.heightCm
                        : ''
                    }
                    onChange={(e) => handleFieldChange('heightCm', e.target.value)}
                    onBlur={(e) => handleFieldBlur('heightCm', e.target.value)}
                    aria-invalid={Boolean(errors.heightCm)}
                    aria-describedby={errors.heightCm ? 'heightCm-error' : undefined}
                    className={cn(errorInputClass('heightCm'))}
                  />
                  <FieldError id="heightCm-error" message={errors.heightCm} />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 pt-4">
              <Label htmlFor="isFeatured">{t('Featured')}</Label>
              <Switch
                id="isFeatured"
                name="isFeatured"
                defaultChecked={product?.isFeatured || false}
              />
            </div>
          </CardContent>
          <CardFooter className="flex justify-end gap-2">
            <Button asChild variant="secondary" disabled={isPending}>
              <Link href="/admin/products">{t('Cancel')}</Link>
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? <Loader2 className="animate-spin" /> : t('Save')}
            </Button>
          </CardFooter>
        </Card>
      </form>

      {product && (
        <div className="space-y-4">
          <div className="relative">
            <Separator />
            <div className="absolute left-1/2 -translate-x-1/2 -top-3 bg-background px-2">
              <span className="text-sm font-medium text-destructive">{t('Danger_Zone')}</span>
            </div>
          </div>
          <Card className="border-destructive">
            <CardHeader>
              <CardTitle className="text-destructive">{t('Delete_Product_Permanently')}</CardTitle>
              <CardDescription>{t('Delete_Permanently_Warning')}</CardDescription>
            </CardHeader>
            <CardFooter>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" disabled={isDeleting}>
                    {isDeleting ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="mr-2 h-4 w-4" />
                    )}
                    {t('Delete_Product_Permanently')}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2">
                      <AlertTriangle className="text-destructive" />
                      {t('Are_you_sure')}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {t('This_action_cannot_be_undone_permanently')}
                      <br />
                      {t('Type_DELETE_to_confirm', { word: 'ELIMINAR' })}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <Input
                    id="delete-confirm"
                    value={deleteConfirmation}
                    onChange={(e) => setDeleteConfirmation(e.target.value)}
                    placeholder="ELIMINAR"
                    autoFocus
                  />
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t('Cancel')}</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      disabled={deleteConfirmation !== 'ELIMINAR' || isDeleting}
                      className="bg-destructive hover:bg-destructive/90"
                    >
                      {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      {t('Delete_Permanently')}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardFooter>
          </Card>
        </div>
      )}
    </div>
  );
}
