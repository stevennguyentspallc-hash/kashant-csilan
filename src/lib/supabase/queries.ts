import { createClient } from "./client";
import type { Product, Category, QuoteRequest } from "@/types";

export async function getCategories(): Promise<Category[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function getFeaturedProducts(): Promise<Product[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("products")
    .select("*, categories(*), product_variants(*), product_rotation_frames(*)")
    .eq("is_featured", true)
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function getProducts(categorySlug?: string): Promise<Product[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("products")
    .select("*, categories(*), product_variants(*), product_rotation_frames(*)")
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw error;

  if (categorySlug) {
    return (data ?? []).filter((p) => p.categories?.slug === categorySlug);
  }
  return data ?? [];
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("products")
    .select("*, categories(*), product_variants(*), product_rotation_frames(*)")
    .eq("slug", slug)
    .eq("is_active", true)
    .order("frame_index", { foreignTable: "product_rotation_frames" })
    .single();
  if (error) return null;
  return data;
}

export async function getProductRotationFrames(productId: string) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("product_rotation_frames")
    .select("*")
    .eq("product_id", productId)
    .order("frame_index");
  if (error) throw error;
  return data ?? [];
}

export async function submitQuoteRequest(
  payload: QuoteRequest
): Promise<{ error: string | null }> {
  const supabase = createClient();
  const { error } = await supabase.from("quote_requests").insert([payload]);
  if (error) return { error: error.message };
  return { error: null };
}
