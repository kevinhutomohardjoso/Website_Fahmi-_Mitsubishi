import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from './supabase';
import { applyProfileBranding } from './theme';

export function useSiteData() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState({
    profile: null,
    sections: [],
    brands: [],
    cars: [],
    gallery: [],
    testimonials: [],
    benefits: [],
    faqs: [],
    creditDocs: [],
    promos: [],
  });

  const load = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setError('Koneksi Supabase belum diatur. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di file .env.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [
        profileRes,
        sectionsRes,
        brandsRes,
        carsRes,
        variantsRes,
        colorsRes,
        photosRes,
        galleryRes,
        testimonialsRes,
        benefitsRes,
        faqsRes,
        creditDocsRes,
        promosRes,
      ] = await Promise.all([
        supabase.from('profile').select('*').eq('id', 1).maybeSingle(),
        supabase.from('sections').select('*').order('sort', { ascending: true }),
        supabase.from('brands').select('*').eq('archived', false),
        supabase.from('cars').select('*').eq('visible', true).order('sort', { ascending: true }),
        supabase.from('variants').select('*').order('sort', { ascending: true }),
        supabase.from('colors').select('*').order('sort', { ascending: true }),
        supabase.from('car_photos').select('*').order('sort', { ascending: true }),
        supabase.from('gallery').select('*').eq('visible', true).order('sort', { ascending: true }),
        supabase.from('testimonials').select('*').eq('visible', true).order('sort', { ascending: true }),
        supabase.from('benefits').select('*').eq('visible', true).order('sort', { ascending: true }),
        supabase.from('faqs').select('*').eq('visible', true).order('sort', { ascending: true }),
        supabase.from('credit_docs').select('*').order('sort', { ascending: true }),
        supabase.from('promos').select('*').order('starts_on', { ascending: false }),
      ]);

      const firstErr = [
        profileRes,
        sectionsRes,
        brandsRes,
        carsRes,
        variantsRes,
        colorsRes,
        photosRes,
        galleryRes,
        testimonialsRes,
        benefitsRes,
        faqsRes,
        creditDocsRes,
        promosRes,
      ].find((r) => r.error)?.error;

      if (firstErr) throw firstErr;

      const brandsMap = new Map((brandsRes.data || []).map((b) => [b.id, b]));
      const variantsByCar = groupBy(variantsRes.data || [], 'car_id');
      const colorsByCar = groupBy(colorsRes.data || [], 'car_id');
      const photosByCar = groupBy(photosRes.data || [], 'car_id');

      const cars = (carsRes.data || [])
        .filter((c) => brandsMap.has(c.brand_id))
        .map((c) => {
          const variants = variantsByCar.get(c.id) || [];
          const photos = photosByCar.get(c.id) || [];
          const coverPhoto = photos.find((p) => p.is_cover) || photos[0] || null;
          const minPrice = variants.length
            ? Math.min(...variants.map((v) => Number(v.price) || 0))
            : null;
          return {
            ...c,
            brand: brandsMap.get(c.brand_id),
            variants,
            colors: colorsByCar.get(c.id) || [],
            photos,
            coverUrl: coverPhoto?.url || '',
            minPrice,
          };
        });

      const profile = profileRes.data || null;
      applyProfileBranding(profile);

      setData({
        profile,
        sections: sectionsRes.data || [],
        brands: brandsRes.data || [],
        cars,
        gallery: galleryRes.data || [],
        testimonials: testimonialsRes.data || [],
        benefits: benefitsRes.data || [],
        faqs: faqsRes.data || [],
        creditDocs: creditDocsRes.data || [],
        promos: promosRes.data || [],
      });
    } catch (err) {
      setError(err?.message || 'Gagal memuat data katalog.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { loading, error, data, reload: load };
}

function groupBy(items, key) {
  const map = new Map();
  items.forEach((item) => {
    const k = item[key];
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(item);
  });
  return map;
}
