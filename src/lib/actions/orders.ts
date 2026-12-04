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
import clientPromise from '@/lib/mongodb';
import { getDb } from '@/lib/product-service'; // Using shared service
import { auth } from '@/auth';
import { getOrderById, getPendingPaymentOrdersCount as getPendingOrdersService } from '@/lib/order-service';
import { createPreference } from '@/lib/mercadopago-service';
import { getCurrentUser } from '@/lib/user-service';
import { sendNewOrderNotification, sendReceiptSubmittedNotification } from '@/lib/email-service';
import { getPopulatedCart } from './cart'; // Importing from sibling module
import { computeShippingQuote, getShippingSettings, getShippingZones } from '@/lib/shipping-service';
import { getMissingAddressFields, isShippingAddressComplete } from '@/lib/address-utils';
import type { ActionResponse, Address, DeliveryMethod, PaymentMethod, OrderItem, OrderStatus, Cart } from '@/lib/types';


export async function createOrder(
    paymentMethod: PaymentMethod,
    deliveryMethod: DeliveryMethod = 'shipping'
): Promise<ActionResponse> {
    const session = await auth();
    const user = await getCurrentUser();
    if (!session?.user?.id || !user) {
        return { success: false, message: "User not authenticated." };
    }

    if (!user.phone || user.phone.replace(/\D/g, '').length < 6) {
        return {
            success: false,
            message: "Por favor, completá tu teléfono / WhatsApp en tu perfil antes de finalizar el pedido.",
        };
    }

    if (deliveryMethod === 'shipping' && !isShippingAddressComplete(user.address)) {
        const missing = getMissingAddressFields(user.address);
        return {
            success: false,
            message: `Faltan datos obligatorios de tu dirección de envío: ${missing.join(', ')}.`,
        };
    }

    const db = await getDb();
    const cartsCollection = db.collection<Cart>('carts');
    const productsCollection = db.collection('products');
    const ordersCollection = db.collection('orders');

    const userId = new ObjectId(session.user.id);
    const cart = await getPopulatedCart(session.user.id);

    if (!cart || cart.items.length === 0) {
        return { success: false, message: "El carrito está vacío." };
    }

    const [zones, settings] = await Promise.all([
        getShippingZones(),
        getShippingSettings(),
    ]);

    const quote = computeShippingQuote({
        deliveryMethod,
        postalCode: user.address?.zipCode,
        subtotal: cart.totalPrice,
        items: cart.items,
        zones,
        settings,
    });

    if (!quote.eligible) {
        return { success: false, message: quote.message };
    }

    const subtotal = cart.totalPrice;
    const shippingCost = quote.cost;
    const finalTotal = subtotal + shippingCost;
    const shippingAddressSnapshot: Address | undefined =
        deliveryMethod === 'shipping' && user.address ? { ...user.address } : undefined;

    const orderItems: OrderItem[] = cart.items.map(item => ({
        productId: item.productId,
        name: item.name,
        slug: item.slug,
        quantity: item.quantity,
        price: item.price,
        image: item.image,
    }));

    let initialStatus: OrderStatus = 'Pendiente';
    if (paymentMethod === 'Transferencia Bancaria' || paymentMethod === 'MercadoPago') {
        initialStatus = 'Pendiente de Pago';
    }

    const baseOrderFields = {
        userId: userId,
        items: orderItems,
        subtotal,
        shippingCost,
        totalPrice: finalTotal,
        deliveryMethod,
        shippingZoneName: quote.zoneName,
        shippingZoneNumber: quote.zoneNumber,
        totalWeightGrams: quote.totalWeightGrams,
        ...(shippingAddressSnapshot ? { shippingAddress: shippingAddressSnapshot } : {}),
        paymentMethod: paymentMethod,
        status: initialStatus,
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    // For MercadoPago, we create the preference first.
    if (paymentMethod === 'MercadoPago') {
        let insertedOrderId: ObjectId | null = null;
        try {
            // Step 1: Create the order in DB to get an ID
            const orderResult = await ordersCollection.insertOne(baseOrderFields);
            const orderId = orderResult.insertedId;
            insertedOrderId = orderId;

            // Step 2: Create MP preference with the real order ID + discriminated shipping item
            const preference = await createPreference({
                id: orderId.toString(),
                items: orderItems,
                user: user,
                shippingCost,
                shippingZoneName: quote.zoneName,
            });

            // Step 3: Update the order with the preference details
            await ordersCollection.updateOne(
                { _id: orderId },
                {
                    $set: {
                        mercadoPagoPreferenceId: preference.id,
                        mercadoPagoInitPoint: preference.init_point
                    }
                }
            );

            // Step 4: Decrease stock
            for (const item of cart.items) {
                await productsCollection.updateOne(
                    { _id: new ObjectId(item.productId) },
                    { $inc: { countInStock: -item.quantity } }
                );
            }

            // Step 5: Clear cart
            await cartsCollection.deleteOne({ userId });

            // Step 6: Send notifications
            const newOrder = await getOrderById(orderId.toString());
            if (newOrder) {
                await sendNewOrderNotification(newOrder, user);
            }

            revalidatePath('/cart');
            revalidatePath('/orders');

            return { success: true, message: "Order created, redirecting to payment.", init_point: preference.init_point };

        } catch (error) {
            if (insertedOrderId) {
                await ordersCollection.deleteOne({ _id: insertedOrderId }).catch(() => {});
            }
            console.error("Failed to create MercadoPago preference or order:", error);
            const message = error instanceof Error ? error.message : 'An unknown error occurred with MercadoPago.';
            return { success: false, message: `No se pudo generar el enlace de pago: ${message}` };
        }
    }

    // --- Flow for other payment methods (Cash, Bank Transfer) ---
    try {
        const result = await ordersCollection.insertOne(baseOrderFields);
        const orderId = result.insertedId;

        for (const item of cart.items) {
            await productsCollection.updateOne(
                { _id: new ObjectId(item.productId) },
                { $inc: { countInStock: -item.quantity } }
            );
        }

        await cartsCollection.deleteOne({ userId });

        const newOrder = await getOrderById(orderId.toString());
        if (newOrder) {
            await sendNewOrderNotification(newOrder, user);
        }

        revalidatePath('/cart');
        revalidatePath('/orders');

        return { success: true, message: "Order created successfully." };

    } catch (error) {
        console.error("Critical error during order creation:", error);
        const message = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { success: false, message: `Failed to create order: ${message}` };
    }
}


export async function updateOrderStatus(orderId: string, formData: FormData): Promise<ActionResponse> {
    const session = await auth();
    if (!session?.user?.isAdmin) {
        return { success: false, message: "User not authorized." };
    }

    const status = formData.get('status') as OrderStatus;
    if (!['Pendiente', 'Pendiente de Pago', 'Pendiente de Confirmación', 'Confirmado', 'Enviado', 'Entregado', 'Cancelado'].includes(status)) {
        return { success: false, message: "Invalid status." };
    }

    try {
        const db = await getDb();
        const ordersCollection = db.collection('orders');

        const result = await ordersCollection.updateOne(
            { _id: new ObjectId(orderId) },
            { $set: { status: status, updatedAt: new Date() } }
        );

        if (result.matchedCount === 0) {
            return { success: false, message: "Order not found." };
        }

    } catch (error) {
        const message = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { success: false, message: `Failed to update order status: ${message}` };
    }

    revalidatePath(`/admin/orders`);
    revalidatePath(`/admin/orders/${orderId}`);
    redirect(`/admin/orders`);
}

export async function submitReceipt(orderId: string, receiptUrl: string): Promise<ActionResponse> {
    const session = await auth();
    const user = await getCurrentUser();
    if (!session?.user?.id || !user) {
        return { success: false, message: "User not authenticated." };
    }

    try {
        const db = await getDb();
        const ordersCollection = db.collection('orders');

        const result = await ordersCollection.findOneAndUpdate(
            { _id: new ObjectId(orderId), userId: new ObjectId(session.user.id) },
            {
                $set: {
                    status: 'Pendiente de Confirmación' as OrderStatus,
                    receiptUrl: receiptUrl,
                    updatedAt: new Date()
                }
            },
            { returnDocument: 'after' }
        );

        if (!result) {
            return { success: false, message: "Order not found or you are not authorized to update it." };
        }

        const updatedOrder = await getOrderById(orderId);

        if (updatedOrder) {
            await sendReceiptSubmittedNotification(updatedOrder, user);
        }

        revalidatePath('/orders');
        revalidatePath(`/admin/orders/${orderId}`);
        revalidatePath('/admin/orders');
        return { success: true, message: "Receipt submitted successfully." };

    } catch (error) {
        const message = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { success: false, message: `Failed to submit receipt: ${message}` };
    }
}

export async function getPendingPaymentCount(): Promise<number> {
    return getPendingOrdersService();
}

export async function cancelOrder(orderId: string): Promise<ActionResponse> {
    const session = await auth();
    if (!session?.user?.id) {
        return { success: false, message: "Usuario no autenticado." };
    }

    const db = await getDb();
    const ordersCollection = db.collection('orders');
    const productsCollection = db.collection('products');
    const userId = new ObjectId(session.user.id);

    if (!ObjectId.isValid(orderId)) {
        return { success: false, message: "ID de pedido inválido." };
    }
    const orderObjectId = new ObjectId(orderId);

    const order = await ordersCollection.findOne({ _id: orderObjectId, userId });

    if (!order) {
        return { success: false, message: "Pedido no encontrado o no autorizado." };
    }

    if (order.status !== 'Pendiente de Pago') {
        return { success: false, message: "Solo se pueden cancelar los pedidos pendientes de pago." };
    }

    // Use a transaction to ensure atomicity
    const client = await clientPromise;
    const dbSession = client.startSession();

    try {
        await dbSession.withTransaction(async () => {
            // Restore stock for each item in the order
            for (const item of order.items) {
                await productsCollection.updateOne(
                    { _id: new ObjectId(item.productId) },
                    { $inc: { countInStock: item.quantity } },
                    { session: dbSession }
                );
            }

            // Update order status to "Cancelled"
            const result = await ordersCollection.updateOne(
                { _id: orderObjectId },
                {
                    $set: {
                        status: 'Cancelado' as OrderStatus,
                        updatedAt: new Date()
                    }
                },
                { session: dbSession }
            );

            if (result.matchedCount === 0) {
                throw new Error("No se pudo encontrar el pedido para actualizar.");
            }
        });

    } catch (error) {
        const message = error instanceof Error ? error.message : 'Ocurrió un error desconocido.';
        return { success: false, message: `Error al cancelar el pedido: ${message}` };
    } finally {
        await dbSession.endSession();
    }

    revalidatePath('/orders');
    return { success: true, message: 'El pedido ha sido cancelado exitosamente.' };
}
