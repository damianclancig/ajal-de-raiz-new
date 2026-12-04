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
import type { ActionResponse, SlideState } from '@/lib/types';

async function getServerTranslator() {
  const lang = await getLanguage();
  return (key: keyof typeof translations) => translations[key][lang] || translations[key].es;
}

async function isAdminSession(): Promise<boolean> {
  const session = await auth();
  return Boolean(session?.user?.isAdmin);
}

export async function createSlide(formData: FormData): Promise<ActionResponse> {
  const t = await getServerTranslator();
  if (!(await isAdminSession())) {
    return { success: false, message: t('Unauthorized_Action') };
  }

  try {
    const db = await getDb();
    const slidesCollection = db.collection('heroSlides');

    const headline = (formData.get('headline') as string) || '';
    const subtext = (formData.get('subtext') as string) || '';
    const image = ((formData.get('image') as string) || '').trim();
    const state = formData.get('state') as SlideState;
    const buttonLink = (formData.get('buttonLink') as string) || '';

    if (!image) {
      return { success: false, message: t('Slide_Image_Required') };
    }

    if (!['habilitado', 'deshabilitado'].includes(state)) {
      return { success: false, message: t('Slide_Invalid_State') };
    }

    const newSlideData = {
      headline,
      subtext,
      image,
      buttonLink,
      state,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await slidesCollection.insertOne(newSlideData);
    if (!result.insertedId) {
      throw new Error(t('Error_Title'));
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : t('Generic_Error_Title');
    return { success: false, message };
  }

  revalidatePath('/admin/slides');
  revalidatePath('/');
  redirect('/admin/slides');
}

export async function updateSlide(slideId: string, formData: FormData): Promise<ActionResponse> {
  const t = await getServerTranslator();
  if (!(await isAdminSession())) {
    return { success: false, message: t('Unauthorized_Action') };
  }

  try {
    if (!ObjectId.isValid(slideId)) {
      return { success: false, message: t('Slide_Invalid_Id') };
    }
    const db = await getDb();
    const slidesCollection = db.collection('heroSlides');

    const headline = (formData.get('headline') as string) || '';
    const subtext = (formData.get('subtext') as string) || '';
    const image = ((formData.get('image') as string) || '').trim();
    const state = formData.get('state') as SlideState;
    const buttonLink = (formData.get('buttonLink') as string) || '';

    if (!image) {
      return { success: false, message: t('Slide_Image_Required') };
    }

    if (!['habilitado', 'deshabilitado'].includes(state)) {
      return { success: false, message: t('Slide_Invalid_State') };
    }

    const updateData = {
      headline,
      subtext,
      image,
      buttonLink,
      state,
      updatedAt: new Date(),
    };

    const result = await slidesCollection.updateOne(
      { _id: new ObjectId(slideId) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return { success: false, message: t('Slide_Not_Found') };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : t('Generic_Error_Title');
    return { success: false, message };
  }

  revalidatePath('/admin/slides');
  revalidatePath(`/admin/slides/${slideId}/edit`);
  revalidatePath('/');
  redirect('/admin/slides');
}

export async function deleteSlide(slideId: string): Promise<ActionResponse> {
  const t = await getServerTranslator();
  if (!(await isAdminSession())) {
    return { success: false, message: t('Unauthorized_Action') };
  }

  try {
    if (!ObjectId.isValid(slideId)) {
      return { success: false, message: t('Slide_Invalid_Id') };
    }
    const db = await getDb();
    const slidesCollection = db.collection('heroSlides');

    const result = await slidesCollection.deleteOne({ _id: new ObjectId(slideId) });

    if (result.deletedCount === 0) {
      return { success: false, message: t('Slide_Not_Found') };
    }

    revalidatePath('/admin/slides');
    revalidatePath('/');

    return { success: true, message: t('Slide_Deleted_Desc') };
  } catch (error) {
    const message = error instanceof Error ? error.message : t('Generic_Error_Title');
    return { success: false, message };
  }
}
