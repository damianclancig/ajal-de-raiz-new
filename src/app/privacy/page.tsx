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
import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Política de Privacidad',
    description: 'Conoce cómo tratamos y protegemos tus datos personales en Ajal de Raíz.',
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

export default function PrivacyPolicyPage() {
    return (
        <div className="container max-w-4xl mx-auto py-12">
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline text-4xl text-center">Política de Privacidad</CardTitle>
                    <p className="text-center text-xs text-muted-foreground mt-2">Última actualización: 3/12/2026</p>
                </CardHeader>
                <CardContent className="prose prose-stone dark:prose-invert max-w-none space-y-8">
                    <p className="text-center text-muted-foreground">
                        En <strong>Ajal de Raíz</strong> nos comprometemos a garantizar la protección y confidencialidad de los datos personales de nuestros usuarios y clientes. A continuación, detallamos de qué manera recopilamos, utilizamos y resguardamos tu información.
                    </p>
                    <Separator className="!my-8" />

                    <Section title="1. Información que Recopilamos">
                        <p>Recopilamos la información estrictamente necesaria para ofrecerte una experiencia de compra fluida y segura. Esto incluye:</p>
                        <ul className="list-disc pl-5 space-y-1">
                            <li><strong>Datos de Identificación y Contacto:</strong> nombre completo, correo electrónico, número de teléfono / WhatsApp y, opcionalmente, foto de perfil.</li>
                            <li><strong>Dirección de Entrega (para envíos a domicilio):</strong> país, código postal, provincia, ciudad/localidad, barrio, calle, altura, piso/departamento, entre calles e indicaciones adicionales. Al confirmar un pedido con envío a domicilio, se conserva una copia histórica (<em>snapshot</em>) de la dirección asociada a esa orden como respaldo logístico y comercial.</li>
                            <li><strong>Información de Transacciones y Comprobantes:</strong> productos adquiridos, modalidad de entrega, costo de envío, método de pago seleccionado, identificadores de operación de MercadoPago y comprobantes de transferencia bancaria que subas voluntariamente.</li>
                            <li><strong>Datos Técnicos y de Navegación:</strong> cookies de sesión e idioma necesarias para el inicio de sesión y el carrito, verificación antispam en formularios y métricas agregadas de rendimiento.</li>
                        </ul>
                    </Section>

                    <Section title="2. Uso de la Información">
                        <p>Tus datos personales son utilizados para las siguientes finalidades:</p>
                        <ul className="list-disc pl-5 space-y-1">
                            <li>Procesar, facturar y gestionar tus pedidos de plantas, accesorios y servicios.</li>
                            <li>Calcular costos y zonas de envío, despachar paquetes y coordinar entregas propias o retiros en punto de encuentro en Bernal por WhatsApp.</li>
                            <li>Verificar pagos por transferencia bancaria o acreditar pagos realizados mediante MercadoPago.</li>
                            <li>Enviar correos transaccionales vinculados a tu cuenta y pedidos (notificaciones de compra y restablecimiento de contraseña).</li>
                            <li>Brindarte soporte al cliente, atender consultas o reclamos y prevenir accesos no autorizados o spam.</li>
                        </ul>
                    </Section>

                    <Section title="3. Protección y Seguridad de los Datos">
                        <p>Implementamos medidas de seguridad técnicas y organizativas para evitar la pérdida, mal uso, alteración o acceso no autorizado a tus datos personales:</p>
                        <ul className="list-disc pl-5 space-y-1">
                            <li><strong>Transacciones Seguras:</strong> no almacenamos ni tenemos acceso a los datos de tus tarjetas de crédito o débito. Los pagos electrónicos son procesados directamente por <strong>MercadoPago</strong> bajo sus estándares de seguridad y cifrado.</li>
                            <li><strong>Contraseñas Cifradas:</strong> las credenciales de acceso se almacenan mediante hash seguro (bcrypt) y nunca en texto plano.</li>
                            <li><strong>Acceso Restringido:</strong> únicamente los administradores autorizados de Ajal de Raíz pueden acceder a la información de pedidos y usuarios para su gestión operativa.</li>
                        </ul>
                    </Section>

                    <Section title="4. Proveedores y Transferencia Limitada a Terceros">
                        <p>No vendemos, alquilamos ni comercializamos tus datos personales bajo ninguna circunstancia. Para operar la plataforma y cumplir con tus pedidos, únicamente compartimos la información estrictamente indispensable con los siguientes terceros:</p>
                        <ul className="list-disc pl-5 space-y-1">
                            <li><strong>Empresas de mensajería, flete y correo:</strong> nombre, dirección de entrega completa y teléfono de contacto para despachar y entregar pedidos en Zonas 3 y 4.</li>
                            <li><strong>MercadoPago:</strong> datos básicos de identificación y detalle de ítems/envío necesarios para generar y confirmar pagos.</li>
                            <li><strong>Cloudinary:</strong> almacenamiento seguro de archivos multimedia cargados por usuarios (fotos de perfil y comprobantes de transferencia bancaria).</li>
                            <li><strong>Maileroo:</strong> envío de correos electrónicos transaccionales (recuperación de contraseña, formularios de contacto y avisos de pedidos).</li>
                            <li><strong>Infraestructura, seguridad y analítica:</strong> proveedores de alojamiento web, base de datos (<strong>MongoDB</strong>), protección antispam (<strong>Google reCAPTCHA</strong>) y métricas agregadas de uso (<strong>Vercel Analytics</strong>).</li>
                        </ul>
                    </Section>

                    <Section title="5. Tus Derechos (Ley N° 25.326 — Derechos ARCO)">
                        <p>Conforme a la <strong>Ley N° 25.326 de Protección de Datos Personales</strong> de la República Argentina, tienes derecho a acceder, rectificar, actualizar y solicitar la supresión de tus datos personales almacenados en nuestra base de datos. Puedes editar tus datos desde la sección <em>Mi Perfil</em> o enviarnos una solicitud formal a través de nuestros canales de contacto.</p>
                        <p className="text-xs pt-2">
                            <em>El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos en forma gratuita a intervalos no inferiores a seis meses, salvo que se acredite un interés legítimo al efecto conforme lo establecido en el artículo 14, inciso 3 de la Ley N° 25.326. La <strong>Agencia de Acceso a la Información Pública (AAIP)</strong>, en su carácter de Órgano de Control de la Ley N° 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.</em>
                        </p>
                    </Section>

                    <Section title="6. Modificaciones a esta Política">
                        <p>Nos reservamos el derecho de modificar esta Política de Privacidad en cualquier momento para reflejar cambios operativos o legales. Cualquier actualización será publicada en esta misma página indicando la fecha de última revisión.</p>
                    </Section>

                    <Section title="7. Contacto">
                        <p>Si tienes alguna pregunta o inquietud respecto a cómo tratamos tus datos personales, puedes escribirnos a:</p>
                        <ul className="list-disc pl-5 space-y-1">
                            <li><strong>Email:</strong> <a href={`mailto:${contactEmail}`} className="text-primary hover:underline">{contactEmail}</a></li>
                            <li><strong>Teléfono/WhatsApp:</strong> <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">+{whatsappNumber}</a></li>
                            <li><strong>Redes Sociales:</strong> <a href={`https://instagram.com/${instagramUsername}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Instagram</a></li>
                        </ul>
                    </Section>

                    <div className="text-center pt-4 font-semibold text-foreground">
                        <p><strong>Ajal de Raíz</strong> – Creando mini bosques, protegiendo tus datos 🌱</p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
