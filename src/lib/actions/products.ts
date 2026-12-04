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

'use server';

import { revalidatePath } from 'next/cache';
import { ObjectId } from 'mongodb';
import { redirect } from 'next/navigation';
import crypto from 'crypto';
import { getDb, getPaginatedProducts as getPaginatedProductsService } from '@/lib/product-service';
import { auth } from '@/auth';
import type { ActionResponse, Product, ProductState } from '@/lib/types';
import { createSlug, getImagesFromFormData } from '@/lib/utils-server'; // Imported from shared utils

async function isAdminSession(): Promise<boolean> {
    const session = await auth();
    return Boolean(session?.user?.isAdmin);
}

export async function createProduct(formData: FormData): Promise<ActionResponse> {
    if (!(await isAdminSession())) {
        return { success: false, message: 'No autorizado.' };
    }
    try {
        const db = await getDb();
        const productsCollection = db.collection('products');

        const name = ((formData.get('name') as string) || '').trim();
        const description = ((formData.get('description') as string) || '').trim();
        const category = ((formData.get('category') as string) || '').trim();
        const price = parseFloat(formData.get('price') as string);
        const oldPrice = parseFloat(formData.get('oldPrice') as string);
        const rawStock = ((formData.get('countInStock') as string) || '').trim();
        const countInStock = parseInt(rawStock, 10);
        const weightGrams = parseInt(formData.get('weightGrams') as string, 10);
        const lengthCm = parseFloat(formData.get('lengthCm') as string);
        const widthCm = parseFloat(formData.get('widthCm') as string);
        const heightCm = parseFloat(formData.get('heightCm') as string);
        const images = getImagesFromFormData(formData);

        if (!name || !description || !category || isNaN(price) || price <= 0 || rawStock === '' || isNaN(countInStock) || countInStock < 0) {
            return { success: false, message: 'Completá todos los campos obligatorios del producto (nombre, descripción, categoría, precio mayor a 0 y stock).' };
        }
        if (
            isNaN(weightGrams) ||
            weightGrams <= 0 ||
            isNaN(lengthCm) ||
            lengthCm <= 0 ||
            isNaN(widthCm) ||
            widthCm <= 0 ||
            isNaN(heightCm) ||
            heightCm <= 0
        ) {
            return {
                success: false,
                message: 'El peso (en gramos) y las dimensiones (largo, ancho y alto en cm) son obligatorios y deben ser mayores a 0.',
            };
        }

        let slug = createSlug(name);
        const slugExists = await productsCollection.findOne({ slug });
        if (slugExists) {
            const randomSuffix = crypto.randomBytes(3).toString('hex');
            slug = `${slug}-${randomSuffix}`;
        }

        const newProductData: Omit<Product, 'id'> = {
            name: name,
            slug: slug,
            description: description,
            care: formData.get('care') as string || '',
            category: category,
            price: price,
            oldPrice: !isNaN(oldPrice) && oldPrice > 0 ? oldPrice : undefined,
            images: images,
            brand: formData.get('brand') as string || 'Ajal',
            isFeatured: formData.get('isFeatured') === 'on',
            state: 'activo' as ProductState,
            rating: 0,
            numReviews: 0,
            countInStock: countInStock,
            dataAiHint: '',
            weightGrams,
            dimensions: {
                lengthCm,
                widthCm,
                heightCm,
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        const result = await productsCollection.insertOne(newProductData);

        if (!result.insertedId) {
            throw new Error('Failed to create product.');
        }

    } catch (error) {
        console.error(error);
        const message = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { success: false, message: `Failed to create product: ${message}` };
    }

    revalidatePath('/admin');
    revalidatePath('/products');
    revalidatePath('/');
    redirect('/admin/products');
}

export async function updateProduct(productId: string, formData: FormData): Promise<ActionResponse> {
    if (!(await isAdminSession())) {
        return { success: false, message: 'No autorizado.' };
    }
    try {
        if (!ObjectId.isValid(productId)) {
            return { success: false, message: 'Invalid product ID.' };
        }
        const db = await getDb();
        const productsCollection = db.collection('products');

        const name = ((formData.get('name') as string) || '').trim();
        const description = ((formData.get('description') as string) || '').trim();
        const category = ((formData.get('category') as string) || '').trim();
        const price = parseFloat(formData.get('price') as string);
        const oldPrice = parseFloat(formData.get('oldPrice') as string);
        const rawStock = ((formData.get('countInStock') as string) || '').trim();
        const countInStock = parseInt(rawStock, 10);
        const weightGrams = parseInt(formData.get('weightGrams') as string, 10);
        const lengthCm = parseFloat(formData.get('lengthCm') as string);
        const widthCm = parseFloat(formData.get('widthCm') as string);
        const heightCm = parseFloat(formData.get('heightCm') as string);
        const state = formData.get('state') as ProductState;
        const images = getImagesFromFormData(formData);


        if (!name || !description || !category || isNaN(price) || price <= 0 || rawStock === '' || isNaN(countInStock) || countInStock < 0) {
            return { success: false, message: 'Completá todos los campos obligatorios del producto (nombre, descripción, categoría, precio mayor a 0 y stock).' };
        }
        if (!['activo', 'inactivo', 'vendido'].includes(state)) {
            return { success: false, message: 'Invalid state value.' };
        }
        if (
            isNaN(weightGrams) ||
            weightGrams <= 0 ||
            isNaN(lengthCm) ||
            lengthCm <= 0 ||
            isNaN(widthCm) ||
            widthCm <= 0 ||
            isNaN(heightCm) ||
            heightCm <= 0
        ) {
            return {
                success: false,
                message: 'El peso (en gramos) y las dimensiones (largo, ancho y alto en cm) son obligatorios y deben ser mayores a 0.',
            };
        }

        const updateFields: { [key: string]: any } = {
            name: name,
            description: description,
            care: formData.get('care') as string || '',
            category: category,
            price: price,
            images: images,
            brand: formData.get('brand') as string,
            isFeatured: formData.get('isFeatured') === 'on',
            state: state,
            countInStock: countInStock,
            weightGrams,
            dimensions: {
                lengthCm,
                widthCm,
                heightCm,
            },
            updatedAt: new Date().toISOString(),
        };

        const updateOperation: { $set: Partial<Omit<Product, 'id'>>; $unset?: { oldPrice?: number } } = {
            $set: updateFields,
        };

        if (!isNaN(oldPrice) && oldPrice > 0) {
            updateFields.oldPrice = oldPrice;
        } else {
            updateOperation.$unset = { oldPrice: 1 };
        }

        const result = await productsCollection.updateOne(
            { _id: new ObjectId(productId) },
            updateOperation
        );

        if (result.matchedCount === 0) {
            return { success: false, message: 'Product not found.' };
        }

    } catch (error) {
        console.error(error);
        const message = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { success: false, message: `Failed to update product: ${message}` };
    }

    revalidatePath('/admin');
    revalidatePath(`/admin/products/${productId}/edit`);
    revalidatePath('/products');
    revalidatePath('/');
    redirect('/admin/products');
}

export async function deleteProduct(productId: string): Promise<ActionResponse> {
    if (!(await isAdminSession())) {
        return { success: false, message: 'No autorizado.' };
    }
    try {
        if (!ObjectId.isValid(productId)) {
            return { success: false, message: 'Invalid product ID.' };
        }
        const db = await getDb();
        const productsCollection = db.collection('products');

        const result = await productsCollection.updateOne(
            { _id: new ObjectId(productId) },
            { $set: { state: 'inactivo' as ProductState, updatedAt: new Date().toISOString() } }
        );

        if (result.matchedCount === 0) {
            return { success: false, message: 'Product not found.' };
        }

        const updatedProductDoc = await productsCollection.findOne({ _id: new ObjectId(productId) });
        const productFromDoc = (doc: any): Product => ({
            id: doc._id.toString(),
            name: doc.name,
            slug: doc.slug,
            category: doc.category,
            images: doc.images || [],
            price: doc.price,
            brand: doc.brand,
            rating: doc.rating,
            numReviews: doc.numReviews,
            countInStock: doc.countInStock,
            description: doc.description,
            care: doc.care,
            isFeatured: doc.isFeatured || false,
            state: doc.state || 'inactivo',
            dataAiHint: doc.dataAiHint || 'product image',
            weightGrams: typeof doc.weightGrams === 'number' ? doc.weightGrams : 0,
            dimensions: {
                lengthCm: typeof doc.dimensions?.lengthCm === 'number' ? doc.dimensions.lengthCm : 0,
                widthCm: typeof doc.dimensions?.widthCm === 'number' ? doc.dimensions.widthCm : 0,
                heightCm: typeof doc.dimensions?.heightCm === 'number' ? doc.dimensions.heightCm : 0,
            },
            hasShippingData:
                typeof doc.weightGrams === 'number' &&
                doc.weightGrams > 0 &&
                typeof doc.dimensions?.lengthCm === 'number' &&
                doc.dimensions.lengthCm > 0 &&
                typeof doc.dimensions?.widthCm === 'number' &&
                doc.dimensions.widthCm > 0 &&
                typeof doc.dimensions?.heightCm === 'number' &&
                doc.dimensions.heightCm > 0,
            createdAt: doc.createdAt?.toString(),
            updatedAt: doc.updatedAt?.toString(),
            oldPrice: doc.oldPrice,
        });
        const updatedProduct = productFromDoc(updatedProductDoc);


        revalidatePath('/admin');
        revalidatePath('/products');
        revalidatePath('/');

        return { success: true, message: 'Product set to inactive.', product: updatedProduct };
    } catch (error) {
        console.error(error);
        const message = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { success: false, message: `Failed to delete product: ${message}` };
    }
}

export async function physicallyDeleteProduct(productId: string): Promise<ActionResponse> {
    if (!(await isAdminSession())) {
        return { success: false, message: 'No autorizado.' };
    }
    try {
        if (!ObjectId.isValid(productId)) {
            return { success: false, message: 'Invalid product ID.' };
        }
        const db = await getDb();
        const productsCollection = db.collection('products');

        const result = await productsCollection.deleteOne({ _id: new ObjectId(productId) });

        if (result.deletedCount === 0) {
            return { success: false, message: 'Product not found or already deleted.' };
        }

    } catch (error) {
        console.error(error);
        const message = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { success: false, message: `Failed to physically delete product: ${message}` };
    }

    revalidatePath('/admin/products');
    revalidatePath('/products');
    revalidatePath('/');
    redirect('/admin/products');
}

export async function getPaginatedProducts(params: {
    offset: number;
    limit: number;
    searchTerm?: string;
    category?: string;
    sortOrder?: string;
    state?: ProductState;
}): Promise<ActionResponse> {
    try {
        const products = await getPaginatedProductsService(params);
        return { success: true, message: 'Products fetched', products };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { success: false, message: `Failed to fetch products: ${message}` };
    }
}
