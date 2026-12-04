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

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Términos y Condiciones',
    description: 'Lee nuestros términos y condiciones antes de utilizar nuestro sitio y realizar compras en Ajal de Raiz.',
};

const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'viveroajalderaiz@gmail.com';
const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '5491168793296';
const instagramUsername = process.env.NEXT_PUBLIC_INSTAGRAM_USERNAME || 'viveroajalderaiz';

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="space-y-3">
        <h2 className="font-headline text-2xl font-semibold text-primary">{title}</h2>
        <div className="space-y-2 text-muted-foreground">{children}</div>
        <Separator className="mt-6 !mb-8" />
    </div>
);

export default function TermsAndConditionsPage() {
    return (
        <div className="container max-w-4xl mx-auto py-12">
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline text-4xl text-center">Términos y Condiciones</CardTitle>
                    <p className="text-center text-xs text-muted-foreground mt-2">Última actualización: 3/12/2026</p>
                </CardHeader>
                <CardContent className="prose prose-stone dark:prose-invert max-w-none space-y-8">
                    <p className="text-center text-muted-foreground">
                        Bienvenido/a a <strong>Ajal de Raíz</strong>. Al acceder y utilizar nuestro sitio web, usted acepta y se compromete a cumplir los siguientes términos y condiciones. Le solicitamos que los lea detenidamente antes de realizar cualquier compra.
                    </p>
                    <Separator className="!my-8" />

                    <Section title="1. Información General">
                        <p>Ajal de Raíz es un vivero y tienda online ubicada en Bernal (Partido de Quilmes, Provincia de Buenos Aires, Argentina), dedicada a la venta de plantas, suculentas, cactus, kokedamas y suministros de jardinería, así como servicios vinculados al cuidado vegetal. Todos nuestros productos son preparados con especial cuidado y dedicación para garantizar su calidad.</p>
                    </Section>

                    <Section title="2. Precios y Métodos de Pago">
                        <p>Todos los precios publicados están expresados en Pesos Argentinos (ARS). El costo de envío, cuando corresponda, se calcula en el carrito antes de confirmar el pedido y se discrimina en el total final a abonar (incluyendo el detalle de pago de MercadoPago).</p>
                        <p>Aceptamos los siguientes medios de pago:</p>
                        <ul className="list-disc pl-5 space-y-1">
                            <li><strong>Efectivo:</strong> disponible para retiro en punto de encuentro en Bernal o entregas coordinadas con reparto propio.</li>
                            <li><strong>Transferencia bancaria:</strong> los datos de cuenta se informan al confirmar el pedido y el comprobante debe subirse desde la sección <em>Mis Pedidos</em> para su verificación.</li>
                            <li><strong>MercadoPago:</strong> tarjetas de crédito, débito y demás medios habilitados por la plataforma.</li>
                        </ul>
                        <p>Los pagos por transferencia bancaria o MercadoPago deberán realizarse dentro de las <strong>48 horas</strong> posteriores a la generación del pedido. En caso de no recibirse el pago en ese plazo, el pedido podrá ser cancelado y el stock liberado automáticamente.</p>
                    </Section>

                    <Section title="3. Modalidades de Entrega y Envíos">
                        <p>Ofrecemos tres modalidades de entrega, cuyas zonas, tarifas, mínimos de compra y bonificaciones de envío gratis vigentes se encuentran publicadas en la sección <Link href="/#shipping-zones" className="text-primary hover:underline">Zonas y Costos de Envío</Link>:</p>
                        <ul className="list-disc pl-5 space-y-1">
                            <li><strong>Retiro en punto de encuentro (Bernal):</strong> sin costo adicional. Una vez confirmado el pedido, coordinamos día, horario y punto de encuentro en Bernal vía WhatsApp.</li>
                            <li><strong>Reparto propio (Zonas 1 y 2 — Partido de Quilmes y GBA cercano):</strong> entregas realizadas con vehículo propio desde Bernal, coordinando previamente día y franja horaria con el comprador.</li>
                            <li><strong>Flete o correo embalado (Zonas 3 y 4 — AMBA extendido y Resto del País):</strong> envíos embalados y protegidos a través de servicios de flete, mensajería o correo (OCA, Andreani, Correo Argentino o encomiendas), cotizados según zona y peso total del pedido.</li>
                        </ul>
                        <ul className="list-disc pl-5 space-y-1 pt-2">
                            <li><strong>Límites de peso y dimensiones:</strong> cada zona cuenta con topes máximos de peso y dimensiones de caja. Si el pedido supera dichos límites, el sitio indicará las opciones disponibles (cotización especial por WhatsApp, división de la compra o retiro en Bernal).</li>
                            <li><strong>Exactitud de la dirección:</strong> para envíos a domicilio es obligatorio completar todos los datos de entrega (calle, altura, entre calles, barrio, localidad, provincia y código postal), los cuales quedan registrados de forma inmutable en la orden. El comprador es responsable de su exactitud; eventuales costos de reenvío por datos erróneos o ausencia en el domicilio correrán por cuenta del comprador.</li>
                            <li><strong>Tiempos de terceros:</strong> una vez despachado el pedido por correo o flete externo, el plazo de entrega depende del transportista. No nos responsabilizamos por demoras imputables a terceros, aunque brindaremos asistencia para el seguimiento.</li>
                        </ul>
                    </Section>

                    <Section title="4. Condiciones de los Productos">
                        <ul className="list-disc pl-5 space-y-1">
                            <li>Las plantas son <strong>seres vivos</strong> y pueden presentar ligeras variaciones en color, tamaño o forma respecto a las fotografías publicadas.</li>
                            <li>Las imágenes de los productos son <strong>propias de Ajal de Raíz</strong> y tienen fines ilustrativos.</li>
                            <li>Recomendamos leer atentamente las <strong>indicaciones de cuidado</strong> incluidas en cada ficha de producto para garantizar su correcto mantenimiento.</li>
                        </ul>
                    </Section>

                    <Section title="5. Propiedad Intelectual">
                        <ul className="list-disc pl-5 space-y-1">
                            <li>Todo el contenido visual, comercial y editorial publicado en este sitio web (imágenes de plantas, descripciones de productos, logotipos, textos y diseños de interfaz) es <strong>propiedad exclusiva de Ajal de Raíz</strong>.</li>
                            <li>El software y código fuente que opera esta plataforma se distribuye públicamente bajo los términos de la <strong>Licencia Apache 2.0</strong>. Esta licencia aplica exclusivamente al código del software y no otorga derechos sobre las marcas comerciales de Ajal de Raíz ni sobre los datos de los usuarios.</li>
                            <li>Queda prohibida la reproducción, distribución o uso comercial del contenido editorial o visual del sitio sin autorización previa y por escrito.</li>
                        </ul>
                    </Section>

                    <Section title="6. Cambios, Devoluciones y Reclamos">
                        <ul className="list-disc pl-5 space-y-1">
                            <li><strong>Plantas y seres vivos:</strong> por tratarse de bienes perecederos que pueden deteriorarse con rapidez (Art. 1116 inc. b del Código Civil y Comercial de la Nación), <strong>no se aceptan devoluciones por arrepentimiento</strong> una vez entregados.</li>
                            <li><strong>Daños durante el transporte:</strong> en caso de recibir una planta o producto dañado en el traslado, el reclamo deberá realizarse dentro de las <strong>24 horas</strong> posteriores a la recepción, enviando fotografías claras del embalaje y del producto afectado por WhatsApp o email para evaluar reemplazo o solución.</li>
                            <li><strong>Accesorios y productos no perecederos</strong> (macetas, herramientas y suministros sin uso): conforme a la Ley N° 24.240 de Defensa del Consumidor, el comprador dispone de <strong>10 días corridos</strong> desde la recepción para ejercer el derecho de revocación, siempre que el producto se encuentre sin uso, en perfectas condiciones y con su embalaje original.</li>
                            <li>No nos responsabilizamos por el deterioro de plantas derivado de cuidados inadecuados posteriores a la entrega.</li>
                        </ul>
                    </Section>

                    <Section title="7. Privacidad y Protección de Datos">
                        <ul className="list-disc pl-5 space-y-1">
                            <li>El tratamiento de los datos personales recopilados en este sitio se rige por nuestra <Link href="/privacy" className="text-primary hover:underline font-medium">Política de Privacidad</Link>, en cumplimiento con la Ley N° 25.326 de Protección de Datos Personales de la República Argentina.</li>
                            <li>Utilizamos tus datos únicamente para procesar pedidos, calcular y coordinar envíos o retiros, gestionar pagos y brindar soporte. Nunca vendemos tu información personal; únicamente compartimos los datos estrictamente necesarios con los proveedores indispensables para operar el servicio (pasarela de pagos, correos/logística e infraestructura tecnológica).</li>
                        </ul>
                    </Section>

                    <Section title="8. Modificaciones a los Términos">
                        <p>Ajal de Raíz se reserva el derecho de modificar estos términos y condiciones, así como las tarifas y condiciones de envío, en cualquier momento. Las modificaciones entrarán en vigencia desde su publicación en el sitio web y no afectarán pedidos ya confirmados con anterioridad.</p>
                    </Section>

                    <Section title="9. Contacto">
                        <p>Para consultas, reclamos o solicitudes especiales, puede comunicarse con nosotros a través de:</p>
                        <ul className="list-disc pl-5 space-y-1">
                            <li><strong>Email:</strong> <a href={`mailto:${contactEmail}`} className="text-primary hover:underline">{contactEmail}</a></li>
                            <li><strong>Teléfono/WhatsApp:</strong> <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">+{whatsappNumber}</a></li>
                            <li><strong>Redes Sociales:</strong> <a href={`https://instagram.com/${instagramUsername}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Instagram</a></li>
                        </ul>
                    </Section>

                    <div className="text-center pt-4 font-semibold text-foreground">
                        <p><strong>Ajal de Raíz</strong> – Creando mini bosques, un rincón verde a la vez 🌱</p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
