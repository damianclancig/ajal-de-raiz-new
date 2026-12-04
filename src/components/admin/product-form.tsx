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



"use client";

import React, { useTransition, useState } from 'react';
import type { Product } from '@/lib/types';
import { useLanguage } from '@/hooks/use-language';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Trash2, AlertTriangle, Droplets, Sun, Sprout, Scale, Ruler } from 'lucide-react';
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

interface ProductFormProps {
  product?: Product | null;
  categories: string[];
}

export default function ProductForm({ product, categories }: ProductFormProps) {
  const { t, language } = useLanguage();
  const [isPending, startTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();
  const { toast } = useToast();
  
  const initialPrice = product?.price ?? 0;
  const initialOldPrice = product?.oldPrice ?? 0;
  const [rawPrice, setRawPrice] = useState(Math.round(initialPrice * 100).toString());
  const [rawOldPrice, setRawOldPrice] = useState(Math.round(initialOldPrice * 100).toString());
  const [weightGramsInput, setWeightGramsInput] = useState<string>(
    product?.weightGrams && product.weightGrams > 0 ? String(product.weightGrams) : ''
  );
  const [deleteConfirmation, setDeleteConfirmation] = useState('');

  const getLocale = () => {
    switch (language) {
      case 'en': return 'en-US';
      case 'pt': return 'pt-BR';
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

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>, isOldPrice = false) => {
    const digits = e.target.value.replace(/[^\d]/g, '');
    const setter = isOldPrice ? setRawOldPrice : setRawPrice;
    setter(digits || "0");
  };

  const handlePriceClick = (e: React.MouseEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const length = input.value.length;
    input.setSelectionRange(length, length);
  };

  const handleSubmit = (formData: FormData) => {
    const numericPrice = parseFloat(rawPrice) / 100;
    formData.set('price', numericPrice.toString());

    const numericOldPrice = parseFloat(rawOldPrice) / 100;
    formData.set('oldPrice', numericOldPrice.toString());
    
    startTransition(async () => {
      const action = product 
        ? updateProduct.bind(null, product.id)
        : createProduct;
        
      const result = await action(formData);

      if (result?.success === false) {
        toast({ title: t('Error_Title'), description: result.message, variant: "destructive" });
      } else {
         toast({ 
          title: product ? t('Product_Updated_Title') : t('Product_Created_Title'), 
          description: t('Product_Saved_Desc') 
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
  }
  
  return (
    <div className="space-y-6">
      <form action={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>{product ? t('Update_Product') : t('Create_Product')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-4">
                 <div>
                    <Label htmlFor="name">{t('Product_Name')}</Label>
                    <Input id="name" name="name" defaultValue={product?.name || ''} required />
                  </div>
                  <div>
                    <Label htmlFor="description">{t('Product_Description')}</Label>
                    <Textarea id="description" name="description" defaultValue={product?.description || ''} rows={5} />
                  </div>
                  <div>
                    <Label htmlFor="care">{t('Product_Care')}</Label>
                    <Textarea id="care" name="care" defaultValue={product?.care || ''} rows={5} />
                    <p className="text-xs text-muted-foreground pt-1 flex items-center gap-4">
                      <span>{t('Use_symbols_for_bullets')}</span>
                      <span className="flex items-center gap-1"><Sprout className="h-3 w-3" /> * (General)</span>
                      <span className="flex items-center gap-1"><Droplets className="h-3 w-3" /> - (Riego)</span>
                      <span className="flex items-center gap-1"><Sun className="h-3 w-3" /> + (Luz)</span>
                    </p>
                  </div>
              </div>
              <div className="space-y-4">
                  <Label htmlFor="images">{t('Images_and_Videos')}</Label>
                  <MultiMediaUploader name="images" defaultValues={product?.images || []} />
              </div>
            </div>
          
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <div>
                <Label htmlFor="category">{t('Category')}</Label>
                <Input 
                  id="category" 
                  name="category" 
                  defaultValue={product?.category || ''} 
                  list="category-list" 
                />
                <datalist id="category-list">
                  {categories.filter(cat => cat !== 'All').map(cat => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>
              <div>
                <Label htmlFor="brand">{t('Brand')}</Label>
                <Input id="brand" name="brand" defaultValue={product?.brand || ''} />
              </div>
              <div>
                <Label htmlFor="oldPrice">{t('Old_Price_Optional')}</Label>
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
              <div>
                <Label htmlFor="price">{t('Price')}</Label>
                <Input
                  id="formattedPrice"
                  value={formatPrice(rawPrice)}
                  onChange={(e) => handlePriceChange(e)}
                  onClick={handlePriceClick}
                  inputMode="numeric"
                  className="text-right"
                />
                 <input type="hidden" name="price" value={parseFloat(rawPrice) / 100} />
              </div>
               <div>
                  <Label htmlFor="countInStock">{t('Stock')}</Label>
                  <Input id="countInStock" name="countInStock" type="number" defaultValue={product?.countInStock || 0} />
                </div>
               <div>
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
              <div>
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <Scale className="h-4 w-4 text-primary" />
                  Logística: Peso y Dimensiones (Obligatorio)
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Necesarios para calcular el costo de envío por peso y validar los límites de caja por zona.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <Label htmlFor="weightGrams" className="flex items-center justify-between">
                    <span>Peso (gramos) *</span>
                    {Number(weightGramsInput) > 0 && (
                      <span className="text-xs font-normal text-muted-foreground">
                        {(Number(weightGramsInput) / 1000).toFixed(2)} kg
                      </span>
                    )}
                  </Label>
                  <Input
                    id="weightGrams"
                    name="weightGrams"
                    type="number"
                    min="1"
                    step="1"
                    required
                    placeholder="Ej: 1500"
                    value={weightGramsInput}
                    onChange={(e) => setWeightGramsInput(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="lengthCm" className="flex items-center gap-1">
                    <Ruler className="h-3.5 w-3.5 text-muted-foreground" />
                    Largo (cm) *
                  </Label>
                  <Input
                    id="lengthCm"
                    name="lengthCm"
                    type="number"
                    min="1"
                    step="0.5"
                    required
                    placeholder="Ej: 25"
                    defaultValue={product?.dimensions?.lengthCm && product.dimensions.lengthCm > 0 ? product.dimensions.lengthCm : ''}
                  />
                </div>
                <div>
                  <Label htmlFor="widthCm" className="flex items-center gap-1">
                    <Ruler className="h-3.5 w-3.5 text-muted-foreground" />
                    Ancho (cm) *
                  </Label>
                  <Input
                    id="widthCm"
                    name="widthCm"
                    type="number"
                    min="1"
                    step="0.5"
                    required
                    placeholder="Ej: 25"
                    defaultValue={product?.dimensions?.widthCm && product.dimensions.widthCm > 0 ? product.dimensions.widthCm : ''}
                  />
                </div>
                <div>
                  <Label htmlFor="heightCm" className="flex items-center gap-1">
                    <Ruler className="h-3.5 w-3.5 text-muted-foreground" />
                    Alto (cm) *
                  </Label>
                  <Input
                    id="heightCm"
                    name="heightCm"
                    type="number"
                    min="1"
                    step="0.5"
                    required
                    placeholder="Ej: 35"
                    defaultValue={product?.dimensions?.heightCm && product.dimensions.heightCm > 0 ? product.dimensions.heightCm : ''}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 pt-4">
              <Label htmlFor="isFeatured" className="">{t('Featured')}</Label>
              <Switch id="isFeatured" name="isFeatured" defaultChecked={product?.isFeatured || false} />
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
                    {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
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
                       {t('Type_DELETE_to_confirm', { word: t('DELETE_CONFIRM_WORD') })}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <Input 
                    id="delete-confirm"
                    value={deleteConfirmation}
                    onChange={(e) => setDeleteConfirmation(e.target.value)}
                    placeholder={t('DELETE_CONFIRM_WORD')}
                    autoFocus
                  />
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t('Cancel')}</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      disabled={deleteConfirmation !== t('DELETE_CONFIRM_WORD') || isDeleting}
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
  )
}
