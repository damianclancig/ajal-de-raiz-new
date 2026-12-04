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



import { getOrderById } from '@/lib/order-service';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { translations } from '@/lib/translations';
import Image from 'next/image';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/ui/status-badge';
import OrderStatusForm from './_components/order-status-form';
import Link from 'next/link';
import { NO_IMAGE_URL, formatDate, formatPrice } from '@/lib/utils';
import { getLanguage } from '@/lib/utils-server';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { MapPin, Truck } from 'lucide-react';

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const order = await getOrderById(id);

    if (!order) {
        notFound();
    }

    const lang = await getLanguage();
    const t = (key: keyof typeof translations) => translations[key][lang] || key;

    return (
        <div className="space-y-6 px-4">
            <h1 className="font-headline text-4xl font-bold">Detalle de la Orden</h1>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-6">
                    {order.receiptUrl && (
                        <Card className="border-primary">
                            <CardHeader>
                                <CardTitle>Comprobante de Pago</CardTitle>
                                <CardDescription>El cliente ha subido un comprobante para esta orden.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Link href={order.receiptUrl} target="_blank" rel="noopener noreferrer">
                                    <div className="relative aspect-video w-full rounded-md overflow-hidden border">
                                        <Image src={order.receiptUrl} alt="Comprobante de pago" fill className="object-contain" />
                                    </div>
                                </Link>
                            </CardContent>
                        </Card>
                    )}
                    <Card>
                        <CardHeader>
                            <CardTitle>Productos</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[80px] hidden md:table-cell">Imagen</TableHead>
                                        <TableHead>Producto</TableHead>
                                        <TableHead>Cantidad</TableHead>
                                        <TableHead className="text-right">Precio</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {order.items.map(item => (
                                        <TableRow key={item.productId}>
                                            <TableCell className="hidden md:table-cell">
                                                <Image
                                                    src={item.image}
                                                    alt={item.name}
                                                    width={64}
                                                    height={64}
                                                    className="rounded-md object-cover"
                                                />
                                            </TableCell>
                                            <TableCell className="font-medium">{item.name}</TableCell>
                                            <TableCell>{item.quantity}</TableCell>
                                            <TableCell className="text-right">${formatPrice(item.price)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Resumen del Pedido</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">ID Pedido</span>
                                <span className="font-mono text-sm">{order.id.substring(0, 8)}...</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Fecha</span>
                                <span>{formatDate(order.createdAt, lang)}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-muted-foreground">Estado</span>
                                <StatusBadge status={order.status} label={t(order.status as any)} className="text-sm px-3 py-1" />
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-muted-foreground">Método de Pago</span>
                                <Badge variant="outline">{t(order.paymentMethod as keyof typeof translations)}</Badge>
                            </div>
                            {order.mercadoPagoPaymentId && (
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">ID Pago MP</span>
                                    <span className="font-mono text-sm">{order.mercadoPagoPaymentId}</span>
                                </div>
                            )}
                            <Separator />
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Modalidad</span>
                                <span className="font-medium flex items-center gap-1">
                                    {order.deliveryMethod === 'pickup' ? (
                                        <><MapPin className="h-3.5 w-3.5 text-primary" /> Retiro en Bernal</>
                                    ) : (
                                        <><Truck className="h-3.5 w-3.5 text-primary" /> {order.shippingZoneName || 'Envío a domicilio'}</>
                                    )}
                                </span>
                            </div>
                            {order.totalWeightGrams && order.totalWeightGrams > 0 && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Peso total</span>
                                    <span>{(order.totalWeightGrams / 1000).toFixed(2)} kg</span>
                                </div>
                            )}
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Subtotal</span>
                                <span>${formatPrice(order.subtotal ?? order.totalPrice, lang)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Envío</span>
                                <span>
                                    {(order.shippingCost ?? 0) === 0
                                        ? 'Gratis'
                                        : `$${formatPrice(order.shippingCost, lang)}`}
                                </span>
                            </div>
                            <Separator />
                            <div className="flex justify-between font-bold text-xl">
                                <span>Total</span>
                                <span>${formatPrice(order.totalPrice, lang)}</span>
                            </div>
                        </CardContent>
                    </Card>
                    {order.deliveryMethod !== 'pickup' && order.shippingAddress && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-lg">
                                    <MapPin className="h-5 w-5 text-primary" />
                                    Dirección de Envío
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-1.5 text-sm">
                                <p className="font-medium">
                                    {order.shippingAddress.street} {order.shippingAddress.number}
                                    {order.shippingAddress.floorOrApt ? ` (${order.shippingAddress.floorOrApt})` : ''}
                                </p>
                                {order.shippingAddress.betweenStreets && (
                                    <p className="text-muted-foreground">
                                        Entre calles: {order.shippingAddress.betweenStreets}
                                    </p>
                                )}
                                <p>
                                    {order.shippingAddress.neighborhood ? `${order.shippingAddress.neighborhood}, ` : ''}
                                    {order.shippingAddress.city}
                                </p>
                                <p className="text-muted-foreground">
                                    {order.shippingAddress.province} — CP {order.shippingAddress.zipCode} ({order.shippingAddress.country || 'Argentina'})
                                </p>
                                {order.shippingAddress.instructions && (
                                    <p className="text-xs text-muted-foreground pt-2 border-t mt-2">
                                        <strong>Indicaciones:</strong> {order.shippingAddress.instructions}
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    )}
                    <Card>
                        <CardHeader>
                            <CardTitle>Actualizar Estado</CardTitle>
                            <CardDescription>Modifica el estado actual del pedido.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <OrderStatusForm order={order} />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
