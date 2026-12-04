
import ContactSection from "@/components/home/contact-section";
import FeaturedProducts from "@/components/home/featured-products";
import HeroBanner from "@/components/home/hero-banner";
import ServicesSection from "@/components/home/services-section";
import ShippingZonesSection from "@/components/home/shipping-zones-section";
import { getFeaturedProducts } from "@/lib/product-service";
import { getActiveSlides } from "@/lib/slide-service";
import { getAllServices } from "@/lib/service-service";
import { getPublicShippingSummary } from "@/lib/shipping-service";
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Ajal de Raiz - Vivero & Jardinería Online',
  description: 'Un toque verde para la vida moderna. Descubre nuestra colección curada de plantas de interior, exterior, y todos los suministros de jardinería que necesitas para tu hogar.',
};

import { auth } from "@/auth";

export default async function Home() {
  const session = await auth();
  const [featuredProducts, slides, services, shippingSummary] = await Promise.all([
    getFeaturedProducts(),
    getActiveSlides(),
    getAllServices(),
    getPublicShippingSummary(),
  ]);

  return (
    <div className="space-y-12 md:space-y-16 lg:space-y-20">
      <HeroBanner slides={slides} isAdmin={session?.user?.isAdmin} />
      <FeaturedProducts products={featuredProducts} isAdmin={session?.user?.isAdmin} />
      <ServicesSection services={services} />
      <ContactSection />
      <ShippingZonesSection shippingSummary={shippingSummary} />
    </div>
  );
}
