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
import { auth } from '@/auth';
import { getDb } from '@/lib/product-service';
import { getLanguage } from '@/lib/utils-server';
import { translations } from '@/lib/translations';
import type { ActionResponse, Service } from '@/lib/types';

async function getServerTranslator() {
  const lang = await getLanguage();
  return (key: keyof typeof translations) => translations[key][lang] || translations[key].es;
}

async function isAdminSession(): Promise<boolean> {
  const session = await auth();
  return Boolean(session?.user?.isAdmin);
}

export async function createService(formData: FormData): Promise<ActionResponse> {
  const t = await getServerTranslator();
  if (!(await isAdminSession())) {
    return { success: false, message: t('Unauthorized_Action') };
  }

  try {
    const db = await getDb();
    const servicesCollection = db.collection('services');

    const details = ((formData.get('details') as string) || '')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    const newService: Omit<Service, 'id'> = {
      icon: ((formData.get('icon') as string) || '').trim(),
      title: ((formData.get('title') as string) || '').trim(),
      description: ((formData.get('description') as string) || '').trim(),
      details,
      price: ((formData.get('price') as string) || '').trim(),
      note: ((formData.get('note') as string) || '').trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (!newService.title || !newService.description || !newService.price || !newService.icon) {
      return { success: false, message: t('Service_Required_Fields') };
    }

    await servicesCollection.insertOne(newService);
  } catch (error) {
    const message = error instanceof Error ? error.message : t('Generic_Error_Title');
    return { success: false, message };
  }

  revalidatePath('/admin/services');
  revalidatePath('/');
  redirect('/admin/services');
}

export async function updateService(serviceId: string, formData: FormData): Promise<ActionResponse> {
  const t = await getServerTranslator();
  if (!(await isAdminSession())) {
    return { success: false, message: t('Unauthorized_Action') };
  }

  if (!ObjectId.isValid(serviceId)) {
    return { success: false, message: t('Service_Invalid_Id') };
  }

  try {
    const db = await getDb();
    const servicesCollection = db.collection('services');

    const details = ((formData.get('details') as string) || '')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    const updateData: Partial<Service> = {
      icon: ((formData.get('icon') as string) || '').trim(),
      title: ((formData.get('title') as string) || '').trim(),
      description: ((formData.get('description') as string) || '').trim(),
      details,
      price: ((formData.get('price') as string) || '').trim(),
      note: ((formData.get('note') as string) || '').trim(),
      updatedAt: new Date().toISOString(),
    };

    if (!updateData.title || !updateData.description || !updateData.price || !updateData.icon) {
      return { success: false, message: t('Service_Required_Fields') };
    }

    const result = await servicesCollection.updateOne(
      { _id: new ObjectId(serviceId) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return { success: false, message: t('Service_Not_Found') };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : t('Generic_Error_Title');
    return { success: false, message };
  }

  revalidatePath('/admin/services');
  revalidatePath('/');
  redirect('/admin/services');
}

export async function deleteService(serviceId: string): Promise<ActionResponse> {
  const t = await getServerTranslator();
  if (!(await isAdminSession())) {
    return { success: false, message: t('Unauthorized_Action') };
  }

  if (!ObjectId.isValid(serviceId)) {
    return { success: false, message: t('Service_Invalid_Id') };
  }

  try {
    const db = await getDb();
    const servicesCollection = db.collection('services');
    const result = await servicesCollection.deleteOne({ _id: new ObjectId(serviceId) });

    if (result.deletedCount === 0) {
      return { success: false, message: t('Service_Not_Found') };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : t('Generic_Error_Title');
    return { success: false, message };
  }

  revalidatePath('/admin/services');
  revalidatePath('/');
  return { success: true, message: t('Service_Deleted_Desc') };
}
