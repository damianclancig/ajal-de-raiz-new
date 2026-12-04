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


import { v2 as cloudinary } from 'cloudinary';
import { auth } from '@/auth';

// Configure Cloudinary at the module level
cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_SECRET,
});

const USER_ALLOWED_FOLDERS = new Set([
  'ajal-de-raiz/Comprobantes',
  'ajal-de-raiz/Profiles',
]);

const ADMIN_ALLOWED_FOLDERS = new Set([
  ...USER_ALLOWED_FOLDERS,
  'ajal-de-raiz/Productos',
  'ajal-de-raiz/Novedades',
]);

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const timestamp = Math.round(new Date().getTime() / 1000);

  try {
    const body = await request.json().catch(() => ({}));
    const { transformation, folder } = body;

    const allowedFolders = session.user.isAdmin ? ADMIN_ALLOWED_FOLDERS : USER_ALLOWED_FOLDERS;
    if (typeof folder !== 'string' || !allowedFolders.has(folder)) {
      return Response.json({ error: 'Forbidden upload folder' }, { status: 403 });
    }

    const paramsToSign: { timestamp: number; transformation?: string; folder: string } = {
      timestamp,
      folder,
    };

    if (typeof transformation === 'string' && transformation.length > 0) {
      paramsToSign.transformation = transformation;
    }

    const signature = cloudinary.utils.api_sign_request(
      paramsToSign,
      process.env.CLOUDINARY_SECRET!
    );

    const responseBody: { signature: string; timestamp: number; transformation?: string } = {
      signature,
      timestamp,
    };

    if (paramsToSign.transformation) {
      responseBody.transformation = paramsToSign.transformation;
    }

    return Response.json(responseBody);
  } catch (error) {
    console.error('Error signing Cloudinary request:', error);
    return Response.json({ error: 'Failed to sign request' }, { status: 500 });
  }
}
