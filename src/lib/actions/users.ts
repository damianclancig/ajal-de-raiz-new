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
import { getDb } from '@/lib/product-service'; // Using shared getDb
import { auth } from '@/auth';
import type { ActionResponse, Address } from '@/lib/types';

async function isAdminSession(): Promise<boolean> {
    const session = await auth();
    return Boolean(session?.user?.isAdmin);
}

export async function updateUser(userId: string, formData: FormData): Promise<ActionResponse> {
    if (!(await isAdminSession())) {
        return { success: false, message: 'No autorizado.' };
    }
    try {
        if (!ObjectId.isValid(userId)) {
            return { success: false, message: 'Invalid user ID.' };
        }
        const db = await getDb();
        const usersCollection = db.collection('users');

        const name = formData.get('name') as string;
        if (!name) {
            return { success: false, message: 'Name is required.' };
        }

        const address: Address = {
            street: ((formData.get('street') as string) || '').trim(),
            number: ((formData.get('number') as string) || '').trim(),
            floorOrApt: ((formData.get('floorOrApt') as string) || '').trim(),
            betweenStreets: ((formData.get('betweenStreets') as string) || '').trim(),
            neighborhood: ((formData.get('neighborhood') as string) || '').trim(),
            city: ((formData.get('city') as string) || '').trim(),
            province: ((formData.get('province') as string) || '').trim(),
            country: ((formData.get('country') as string) || 'Argentina').trim() || 'Argentina',
            zipCode: ((formData.get('zipCode') as string) || '').trim(),
            instructions: ((formData.get('instructions') as string) || '').trim(),
        };

        const updateData = {
            name: name,
            isAdmin: formData.get('isAdmin') === 'on',
            phone: formData.get('phone') as string,
            address: address,
            updatedAt: new Date(),
        };

        const result = await usersCollection.updateOne(
            { _id: new ObjectId(userId) },
            { $set: updateData }
        );

        if (result.matchedCount === 0) {
            return { success: false, message: 'User not found.' };
        }

    } catch (error) {
        console.error(error);
        const message = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { success: false, message: `Failed to update user: ${message}` };
    }

    revalidatePath('/admin/users');
    revalidatePath(`/admin/users/${userId}/edit`);
    redirect('/admin/users');
}

export async function deleteUser(userId: string): Promise<ActionResponse> {
    if (!(await isAdminSession())) {
        return { success: false, message: 'No autorizado.' };
    }
    try {
        if (!ObjectId.isValid(userId)) {
            return { success: false, message: 'Invalid user ID.' };
        }
        const db = await getDb();
        const usersCollection = db.collection('users');

        const result = await usersCollection.deleteOne({ _id: new ObjectId(userId) });

        if (result.deletedCount === 0) {
            return { success: false, message: 'User not found.' };
        }

        revalidatePath('/admin/users');
        return { success: true, message: 'User deleted successfully.' };

    } catch (error) {
        console.error(error);
        const message = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { success: false, message: `Failed to delete user: ${message}` };
    }
}
