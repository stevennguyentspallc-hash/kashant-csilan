"use client";
import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Upload, X, RotateCw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const TOTAL_FRAMES = 24;

interface Frame { frame_index: number; image_url: string; }

function RotationUploadContent() {
  const searchParams = useSearchParams();
  const productId = searchParams.get("id");

  const [productName, setProductName] = useState("");
  const [frames,       setFrames]      = useState<Map<number, Frame>>(new Map());
  const [fetching,     setFetching]    = useState(true);
  const [busy,         setBusy]        = useState(false);
  const [progress,     setProgress]    = useState<{ done: number; total: number } | null>(null);
  const [error,        setError]       = useState<string | null>(null);

  const supabase = createClient();

  const fetchData = useCallback(async () => {
    if (!productId) return;
    const [{ data: product }, { data: rows }] = await Promise.all([
      supabase.from("products").select("name").eq("id", productId).single(),
      supabase.from("product_rotation_frames").select("frame_index, image_url").eq("product_id", productId).order("frame_index"),
    ]);
    setProductName(product?.name ?? "");
    const map = new Map<number, Frame>();
    (rows ?? []).forEach((r) => map.set(r.frame_index, r));
    setFrames(map);
    setFetching(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const uploadOne = async (file: File, frameIndex: number) => {
    const ext      = file.name.split(".").pop();
    const fileName = `rotation/${productId}/${frameIndex}-${Date.now()}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from("product-images")
      .upload(fileName, file, { upsert: true });
    if (uploadErr) throw uploadErr;

    const { data: urlData } = supabase.storage.from("product-images").getPublicUrl(fileName);

    const { error: dbErr } = await supabase
      .from("product_rotation_frames")
      .upsert(
        { product_id: productId, frame_index: frameIndex, image_url: urlData.publicUrl },
        { onConflict: "product_id,frame_index" }
      );
    if (dbErr) throw dbErr;
  };

  // Single-slot upload (click one empty/filled cell)
  const handleSlotUpload = async (frameIndex: number, file: File) => {
    setError(null);
    setBusy(true);
    try {
      await uploadOne(file, frameIndex);
      await fetchData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  // Bulk upload — fills the next empty slots in order, ideally 24 files taken
  // 15° apart around the product.
  const handleBulkUpload = async (fileList: FileList) => {
    setError(null);
    const files = Array.from(fileList).slice(0, TOTAL_FRAMES);
    if (files.length === 0) return;
    setBusy(true);
    setProgress({ done: 0, total: files.length });
    try {
      const emptySlots: number[] = [];
      for (let i = 0; i < TOTAL_FRAMES && emptySlots.length < files.length; i++) {
        if (!frames.has(i)) emptySlots.push(i);
      }
      // If there aren't enough empty slots left, just overwrite from 0.
      const targets = emptySlots.length >= files.length ? emptySlots : Array.from({ length: files.length }, (_, i) => i);

      for (let i = 0; i < files.length; i++) {
        await uploadOne(files[i], targets[i]);
        setProgress({ done: i + 1, total: files.length });
      }
      await fetchData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const handleDelete = async (frameIndex: number, imageUrl: string) => {
    if (!confirm(`Delete frame ${frameIndex}?`)) return;
    try {
      await supabase.from("product_rotation_frames").delete().eq("product_id", productId!).eq("frame_index", frameIndex);
      const path = imageUrl.split("/product-images/")[1];
      if (path) await supabase.storage.from("product-images").remove([path]);
      await fetchData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const clearAll = async () => {
    if (!confirm("Remove all 360° frames for this product? This cannot be undone.")) return;
    setBusy(true);
    try {
      await supabase.from("product_rotation_frames").delete().eq("product_id", productId!);
      await fetchData();
    } finally {
      setBusy(false);
    }
  };

  if (!productId) {
    return <div className="text-charcoal-800/60 text-sm">Missing product id.</div>;
  }

  const count = frames.size;

  return (
    <div>
      <div className="flex items-center gap-4 mb-2">
        <Link href="/admin/products" className="text-charcoal-800/40 hover:text-white">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="font-serif text-2xl md:text-3xl font-bold text-white flex items-center gap-2">
            <RotateCw size={20} className="text-gold-400" /> 360° Rotation Set
          </h1>
          <p className="text-white/50 text-sm mt-1">{fetching ? "Loading…" : productName}</p>
        </div>
      </div>

      <p className="text-charcoal-800/60 text-sm mb-6">
        {count}/{TOTAL_FRAMES} frames uploaded — shoot the product on a turntable, one photo every 15°.
        Products with fewer than 8 frames show the normal photo gallery instead.
      </p>

      {error && <div className="bg-red-950/40 border border-red-500/40 text-red-300 text-sm px-4 py-3 rounded-xl mb-6">{error}</div>}

      {/* Bulk upload */}
      <div className="bg-wood-50 rounded-2xl p-6 border border-wood-800 mb-8 flex flex-col md:flex-row md:items-center gap-4 justify-between">
        <div>
          <h2 className="font-semibold text-charcoal-900 mb-1">Bulk upload</h2>
          <p className="text-xs text-charcoal-800/60">
            Select all 24 photos at once, in rotation order — they&apos;ll fill the empty slots below in sequence.
          </p>
        </div>
        <div className="flex gap-3 shrink-0">
          <label className="inline-flex items-center gap-2 px-5 py-3 bg-wood-500 text-white text-sm tracking-widest uppercase rounded-full hover:bg-wood-600 transition-colors cursor-pointer">
            <Upload size={15} />
            {busy && progress ? `Uploading ${progress.done}/${progress.total}…` : "Upload photos"}
            <input type="file" accept="image/*" multiple hidden disabled={busy}
              onChange={(e) => { if (e.target.files) handleBulkUpload(e.target.files); e.target.value = ""; }} />
          </label>
          {count > 0 && (
            <button onClick={clearAll} disabled={busy}
              className="px-5 py-3 border border-red-500/40 text-red-400 text-sm tracking-widest uppercase rounded-full hover:bg-red-500/10 transition-colors disabled:opacity-40">
              Clear all
            </button>
          )}
        </div>
      </div>

      {/* 24-slot grid */}
      {fetching ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
          {Array.from({ length: TOTAL_FRAMES }, (_, i) => i).map((i) => {
            const frame = frames.get(i);
            return (
              <label key={i}
                className={`group relative aspect-square rounded-xl overflow-hidden border-2 transition-colors cursor-pointer ${
                  frame ? "border-wood-800" : "border-dashed border-wood-300 hover:border-gold-400"
                }`}>
                {frame ? (
                  <>
                    <Image src={frame.image_url} alt={`Frame ${i}`} fill className="object-cover" sizes="140px" />
                    <button type="button" onClick={(e) => { e.preventDefault(); handleDelete(i, frame.image_url); }}
                      className="absolute top-1 right-1 bg-wood-900/80 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <X size={12} />
                    </button>
                  </>
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Upload size={16} className="text-charcoal-800/40" />
                  </div>
                )}
                <span className="absolute bottom-1 left-1.5 text-[10px] text-charcoal-900 bg-wood-900/70 px-1.5 py-0.5 rounded">
                  {i * 15}°
                </span>
                <input type="file" accept="image/*" hidden disabled={busy}
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleSlotUpload(i, f); e.target.value = ""; }} />
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function RotationUploadPage() {
  return (
    <Suspense fallback={
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <RotationUploadContent />
    </Suspense>
  );
}
