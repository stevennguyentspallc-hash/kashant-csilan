"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChevronLeft, ChevronRight, Truck, Shield, Award, Headphones } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Product, Category } from "@/types";
import ProductCard from "@/components/products/ProductCard";
import PromotionsBanner from "@/components/home/PromotionsBanner";
import GallerySection from "@/components/home/GallerySection";
import VideoSection from "@/components/home/VideoSection";
import Tilt from "@/components/ui/Tilt";

interface Banner {
  id: string; title: string; subtitle: string | null;
  cta_text: string | null; cta_link: string | null; image_url: string | null;
}

const WHY_US = [
  { icon: Truck,      title: "Nationwide Freight",  desc: "White-glove delivery to all 50 states." },
  { icon: Award,      title: "Premium Quality",     desc: "Commercial-grade materials for high-traffic salons." },
  { icon: Shield,     title: "Warranty Protected",  desc: "Every piece backed by our warranty program." },
  { icon: Headphones, title: "Bilingual Support",   desc: "English & Vietnamese support, 6 days a week." },
];

export default function HomePage() {
  const [banners,   setBanners]   = useState<Banner[]>([]);
  const [bIdx,      setBIdx]      = useState(0);
  const [products,  setProducts]  = useState<Product[]>([]);
  const [cats,      setCats]      = useState<Category[]>([]);
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [paused,    setPaused]    = useState(false);
  const [parallax,  setParallax]  = useState({ x: 0, y: 0 });
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const heroRef   = useRef<HTMLElement>(null);

  const onHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = heroRef.current?.getBoundingClientRect();
    if (!rect) return;
    setParallax({
      x: (e.clientX - rect.left) / rect.width - 0.5,   // -0.5..0.5
      y: (e.clientY - rect.top) / rect.height - 0.5,
    });
  };

  useEffect(() => {
    const sb = createClient();
    Promise.all([
      sb.from("banners").select("*").eq("is_active", true).order("sort_order"),
      sb.from("products").select("*, categories(*), product_variants(*), product_rotation_frames(*)").eq("is_active", true).order("sort_order"),
      sb.from("categories").select("*").eq("is_active", true).is("parent_id", null).order("sort_order"),
    ]).then(([{ data: b }, { data: p }, { data: c }]) => {
      setBanners(b ?? []);
      setProducts(p ?? []);
      setCats(c ?? []);
    });
  }, []);

  const nextBanner = useCallback(() => {
    setBIdx(i => (i + 1) % Math.max(banners.length, 1));
  }, [banners.length]);

  const prevBanner = () => {
    setBIdx(i => (i - 1 + Math.max(banners.length, 1)) % Math.max(banners.length, 1));
  };

  useEffect(() => {
    if (paused || banners.length <= 1) return;
    timerRef.current = setInterval(nextBanner, 5000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [nextBanner, paused, banners.length]);

  const banner = banners[bIdx];

  const getBannerTitle = () => {
    if (!banner) return "Elevate Your Salon.\nElevate Your Brand.";
    return banner.title.replace(/\\n/g, "\n");
  };

  const filteredProducts = activeCat
    ? products.filter(p => {
        const cat = p.categories as Category | undefined;
        return cat?.slug === activeCat;
      })
    : products.filter(p => p.is_featured);

  const spotlight = products.find(p => {
    const variants = p.product_variants as { image_url?: string }[] | undefined;
    return p.is_featured && variants?.some(v => v.image_url);
  });
  const spotlightImg = (spotlight?.product_variants as { image_url?: string }[] | undefined)?.find(v => v.image_url)?.image_url;

  return (
    <>
      {/* HERO */}
      <section
        ref={heroRef}
        className="relative h-[55vh] min-h-[480px] overflow-hidden bg-wood-900"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => { setPaused(false); setParallax({ x: 0, y: 0 }); }}
        onMouseMove={onHeroMouseMove}
      >
        {banners.map((b, i) => (
          <div key={b.id} className={"absolute inset-0 transition-opacity duration-1000 " + (i === bIdx ? "opacity-100" : "opacity-0")}>
            {b.image_url && (
              <div className="absolute -inset-4 transition-transform duration-300 ease-out"
                style={{ transform: `translate(${parallax.x * -16}px, ${parallax.y * -12}px) scale(1.04)` }}>
                <Image src={b.image_url} alt={b.title} fill className="object-cover" priority={i === 0} sizes="100vw" quality={85} />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-wood-900/80 via-wood-900/40 to-transparent" />
          </div>
        ))}
        {banners.length === 0 && (
          <div className="absolute inset-0 bg-gradient-to-br from-wood-900 via-wood-800 to-wood-700" />
        )}
        <div className="relative h-full flex items-center px-8 lg:px-16">
          <div className="max-w-3xl">
            <p className="text-gold-400 text-xs tracking-widest uppercase mb-4">Slian Solutions</p>
            <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6 whitespace-pre-line">
              {getBannerTitle()}
            </h1>
            {banner?.subtitle && (
              <p className="text-white/70 text-lg max-w-xl leading-relaxed mb-10">{banner.subtitle}</p>
            )}
            <div className="flex flex-wrap gap-4">
              <Link href={banner?.cta_link ?? "/products"}
                className="inline-flex items-center gap-2 px-8 py-4 bg-wood-500 text-white text-sm tracking-widest uppercase hover:bg-wood-600 transition-colors rounded">
                {banner?.cta_text ?? "Shop Collection"} <ArrowRight size={15} />
              </Link>
              <Link href="/contact"
                className="inline-flex items-center gap-2 px-8 py-4 border border-white/40 text-white text-sm tracking-widest uppercase hover:border-gold-400 hover:text-gold-400 transition-colors rounded">
                Contact Us
              </Link>
            </div>
          </div>
        </div>
        {banners.length > 1 && (
          <>
            <button onClick={prevBanner} className="absolute left-6 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 hover:bg-gold-400 text-white rounded-full flex items-center justify-center transition-all z-10">
              <ChevronLeft size={20} />
            </button>
            <button onClick={nextBanner} className="absolute right-6 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 hover:bg-gold-400 text-white rounded-full flex items-center justify-center transition-all z-10">
              <ChevronRight size={20} />
            </button>
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2 z-10">
              {banners.map((_, i) => (
                <button key={i} onClick={() => setBIdx(i)}
                  className={"transition-all rounded-full " + (i === bIdx ? "w-8 h-2 bg-gold-400" : "w-2 h-2 bg-white/40")} />
              ))}
            </div>
          </>
        )}

        {/* Floating spotlight — layered depth card, parallax opposite the background */}
        {spotlight && spotlightImg && (
          <div
            className="hidden lg:block absolute right-16 bottom-10 w-64 z-10 transition-transform duration-300 ease-out"
            style={{ transform: `translate(${parallax.x * 22}px, ${parallax.y * 16}px)` }}
          >
            <Tilt max={6} lift={4}>
              <Link href={`/products/${spotlight.slug}`}
                className="block bg-wood-50/95 backdrop-blur-sm border border-wood-300/30 rounded-2xl p-3 shadow-2xl shadow-black/40">
                <div className="relative aspect-square rounded-xl overflow-hidden mb-3">
                  <Image src={spotlightImg} alt={spotlight.name} fill className="object-cover" sizes="256px" quality={80} />
                </div>
                <p className="text-gold-400 text-[10px] tracking-widest uppercase mb-0.5">Featured piece</p>
                <p className="font-serif text-sm font-bold text-charcoal-900 leading-snug">{spotlight.name}</p>
                {spotlight.price_usd && (
                  <p className="text-xs text-charcoal-800/70 mt-1">From ${spotlight.price_usd.toLocaleString()}</p>
                )}
              </Link>
            </Tilt>
          </div>
        )}
      </section>

      {/* CATEGORY GRID */}
      <section className="py-16 bg-wood-900 border-t border-wood-800">
        <div className="px-6 lg:px-16">
          <div className="mb-8">
            <p className="text-gold-400 text-xs tracking-widest uppercase mb-2">Browse by category</p>
            <h2 className="font-serif text-3xl font-bold text-charcoal-900">Shop by category</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {cats.map(cat => {
              const catProduct = products.find(p => (p.categories as Category | undefined)?.id === cat.id);
              const variants = catProduct?.product_variants as { image_url?: string }[] | undefined;
              const thumb = variants?.[0]?.image_url;
              const count = products.filter(p => (p.categories as Category | undefined)?.id === cat.id).length;
              return (
                <Tilt key={cat.id} max={7} lift={3} className="rounded">
                  <Link href={`/products?category=${cat.slug}`}
                    className="group relative block aspect-square rounded overflow-hidden border border-wood-800 bg-wood-50 shadow-lg shadow-black/0 hover:shadow-black/40 transition-shadow duration-300">
                    {thumb ? (
                      <Image src={thumb} alt={cat.name} fill sizes="220px"
                        className="object-cover opacity-70 group-hover:opacity-95 transition-opacity duration-300" />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center text-charcoal-800 text-xs px-3 text-center">
                        {cat.name}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-wood-900/95 via-wood-900/10 to-transparent" />
                    <div className="absolute left-3 bottom-3 right-3">
                      <h4 className="text-charcoal-900 text-sm font-semibold">{cat.name}</h4>
                      <span className="text-charcoal-800 text-xs">{count} products</span>
                    </div>
                  </Link>
                </Tilt>
              );
            })}
          </div>
        </div>
      </section>

      {/* PRODUCT CENTER */}
      <section className="py-20 bg-cream-50">
        <div className="px-6 lg:px-16">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-gold-400 text-xs tracking-widest uppercase mb-2">Our Collection</p>
              <h2 className="font-serif text-4xl font-bold text-charcoal-900">PRODUCT CENTER</h2>
            </div>
            <Link href="/products" className="inline-flex items-center gap-2 text-sm text-gold-400 hover:text-gold-300 transition-colors uppercase tracking-wider">
              View More <ArrowRight size={14} />
            </Link>
          </div>
          <div className="flex gap-0 border-b border-wood-800 mb-10 overflow-x-auto">
            <button onClick={() => setActiveCat(null)}
              className={"px-5 py-3 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-all " + (!activeCat ? "border-wood-500 text-charcoal-900" : "border-transparent text-charcoal-800 hover:text-white")}>
              Featured
            </button>
            {cats.map(cat => (
              <button key={cat.id} onClick={() => setActiveCat(cat.slug)}
                className={"px-5 py-3 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-all " + (activeCat === cat.slug ? "border-wood-500 text-charcoal-900" : "border-transparent text-charcoal-800 hover:text-white")}>
                {cat.name.toUpperCase()}
              </button>
            ))}
          </div>
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredProducts.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          ) : (
            <div className="text-center py-16 text-charcoal-800">
              <p className="font-serif text-xl">No products yet</p>
            </div>
          )}
        </div>
      </section>

      {/* PROMOTIONS */}
      <PromotionsBanner />

      {/* GALLERY */}
      <GallerySection />

      {/* ABOUT + VIDEO */}
      <section className="py-20 bg-wood-50">
        <div className="px-6 lg:px-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <p className="text-gold-400 text-xs tracking-widest uppercase mb-3">Who We Are</p>
              <h2 className="font-serif text-4xl font-bold text-charcoal-900 mb-6">ABOUT SLIAN SOLUTIONS</h2>
              <p className="text-charcoal-800 leading-relaxed mb-4">
                Slian Solutions was founded with one purpose: to give nail salon owners access to the same quality of furniture that luxury spas enjoy — without the luxury price tag or the hassle of overseas sourcing.
              </p>
              <p className="text-charcoal-800 leading-relaxed mb-8">
                We source, inspect, and ship every piece directly to your salon door. Our bilingual team speaks English and Vietnamese, making it easy to communicate your exact needs.
              </p>
              <div className="grid grid-cols-3 gap-4 mb-8">
                {[{ value: "500+", label: "Salons Served" }, { value: "50", label: "States Covered" }, { value: "8", label: "Product Lines" }].map(({ value, label }) => (
                  <div key={label} className="text-center p-4 bg-wood-900 rounded border border-wood-800">
                    <p className="font-serif text-3xl font-bold text-gold-400">{value}</p>
                    <p className="text-xs text-charcoal-800 uppercase tracking-wider mt-1">{label}</p>
                  </div>
                ))}
              </div>
              <Link href="/about" className="inline-flex items-center gap-2 px-8 py-3.5 bg-wood-500 text-white text-sm tracking-widest uppercase hover:bg-wood-600 transition-colors rounded">
                Learn More <ArrowRight size={14} />
              </Link>
            </div>
            <VideoSection />
          </div>
        </div>
      </section>

      {/* WHY US */}
      <section className="py-16 bg-wood-900">
        <div className="px-6 lg:px-16">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {WHY_US.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-gold-400/10 rounded mb-4">
                  <Icon size={22} className="text-gold-400" />
                </div>
                <h3 className="font-semibold text-white text-sm mb-2">{title}</h3>
                <p className="text-white/40 text-xs leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-wood-500 text-center">
        <div className="px-6">
          <h2 className="font-serif text-3xl font-bold text-white mb-3">Ready to Transform Your Salon?</h2>
          <p className="text-white/70 mb-8">Get a personalized freight quote. No commitment required.</p>
          <Link href="/products" className="inline-flex items-center gap-2 px-10 py-4 bg-white text-wood-700 text-sm tracking-widest uppercase hover:bg-wood-50 transition-colors rounded font-semibold">
            Get Freight Quote <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    </>
  );
}
