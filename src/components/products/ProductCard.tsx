"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { Weight, Ruler, Clock, Eye, RotateCw } from "lucide-react";
import type { Product, ProductVariant } from "@/types";
import QuoteModal from "./QuoteModal";
import Lightbox from "@/components/ui/Lightbox";
import { MIN_ROTATION_FRAMES } from "@/components/products/RotationViewer";

export default function ProductCard({ product }: { product: Product }) {
  const variants  = product.product_variants ?? [];
  const images    = variants.filter(v => v.image_url).map(v => ({ url: v.image_url!, alt: v.color_name }));
  const [imgIdx,   setImgIdx]   = useState(0);
  const [selVar,   setSelVar]   = useState<ProductVariant | null>(variants[0] ?? null);
  const [modal,    setModal]    = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const [hovered,  setHovered]  = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const nextImg = useCallback(() => {
    if (images.length > 1) setImgIdx(i => (i + 1) % images.length);
  }, [images.length]);

  useEffect(() => {
    if (hovered && images.length > 1) {
      timerRef.current = setInterval(nextImg, 1500);
    } else {
      if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
      if (!hovered) setImgIdx(0);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [hovered, nextImg, images.length]);

  const currentImage = images[imgIdx]?.url ?? null;
  const hasRotation  = (product.product_rotation_frames?.length ?? 0) >= MIN_ROTATION_FRAMES;

  return (
    <>
      <div className="group bg-wood-50 border border-wood-800 rounded-2xl overflow-hidden shadow-sm hover:border-gold-400/40 transition-colors"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}>

        {/* Image */}
        <div className="relative aspect-[4/3] bg-wood-100 overflow-hidden cursor-pointer"
          onClick={() => images.length > 0 && setLightbox(true)}>
          {currentImage ? (
            <Image src={currentImage} alt={product.name} fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              quality={75} />
          ) : (
            <Link href={`/products/${product.slug}`}>
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-6xl font-serif text-wood-300">S</span>
              </div>
            </Link>
          )}
          {product.categories && (
            <span className="absolute top-3 left-3 bg-wood-900/85 text-charcoal-900 text-[10px] tracking-widest uppercase px-3 py-1 rounded-full">
              {(product.categories as { name: string }).name}
            </span>
          )}
          {hasRotation && (
            <span className="absolute top-3 right-3 flex items-center gap-1 bg-wood-900/85 text-gold-400 text-[10px] tracking-widest uppercase px-2.5 py-1 rounded-full">
              <RotateCw size={10}/> 360°
            </span>
          )}
          {images.length > 1 && (
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
              {images.map((_, i) => (
                <span key={i} className={`transition-all rounded-full ${i === imgIdx ? "w-4 h-1.5 bg-white" : "w-1.5 h-1.5 bg-white/50"}`} />
              ))}
            </div>
          )}
          {/* Quick view overlay */}
          <div className="absolute inset-0 bg-wood-900/0 group-hover:bg-wood-900/50 transition-colors duration-200 flex items-end justify-center pb-4 pointer-events-none">
            <Link href={`/products/${product.slug}`}
              onClick={e => e.stopPropagation()}
              className="pointer-events-auto opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-200 flex items-center gap-1.5 bg-white text-wood-900 text-[11px] font-semibold tracking-widest uppercase px-4 py-2 rounded-full">
              <Eye size={13}/> Quick view
            </Link>
          </div>
        </div>

        <div className="p-5">
          <Link href={`/products/${product.slug}`}>
            <h3 className="font-serif text-lg font-bold text-charcoal-900 mb-1 hover:text-gold-400 transition-colors cursor-pointer">
              {product.name}
            </h3>
          </Link>

          <div className="flex flex-wrap gap-3 text-xs text-charcoal-800/70 my-3">
            {product.dimensions && <span className="flex items-center gap-1"><Ruler size={11}/> {product.dimensions}</span>}
            {product.weight_lbs && <span className="flex items-center gap-1"><Weight size={11}/> {product.weight_lbs} lbs</span>}
            {product.lead_time  && <span className="flex items-center gap-1"><Clock size={11}/> {product.lead_time}</span>}
          </div>

          {variants.length > 0 && (
            <div className="flex items-center gap-2 mb-4">
              <span className="text-xs text-charcoal-800/60">Color:</span>
              <div className="flex gap-1.5">
                {variants.map((v, i) => (
                  <button key={v.id} title={v.color_name}
                    onClick={() => { setSelVar(v); setImgIdx(i < images.length ? i : 0); }}
                    className={`w-5 h-5 rounded-full border-2 transition-all ${selVar?.id === v.id ? "border-gold-400 scale-110" : "border-transparent hover:border-charcoal-800/40"}`}
                    style={{ backgroundColor: v.color_hex ?? "#ccc" }} />
                ))}
              </div>
              {selVar && <span className="text-xs text-charcoal-800/70">{selVar.color_name}</span>}
            </div>
          )}

          {product.price_usd && (
            <p className="text-sm font-semibold text-gold-400 mb-4">
              Starting at ${product.price_usd.toLocaleString()}
            </p>
          )}

          <button onClick={() => setModal(true)}
            className="w-full py-2.5 bg-wood-500 text-white text-xs tracking-widest uppercase rounded-full hover:bg-wood-600 transition-colors">
            Get Freight Quote
          </button>
        </div>
      </div>

      {modal    && <QuoteModal product={product} selectedVariant={selVar} onClose={() => setModal(false)} />}
      {lightbox && images.length > 0 && (
        <Lightbox images={images} startIndex={imgIdx} onClose={() => setLightbox(false)} />
      )}
    </>
  );
}
