const FALLBACK_SUPABASE_URL = 'https://xyofxelxhoiyekipfkkf.supabase.co';
const FALLBACK_SUPABASE_ANON_KEY = 'sb_publishable_-TUS_uAX2w87nK2pnI2EcQ_lkbPaCM2';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function fetchJson(url, anonKey) {
  const res = await fetch(url, {
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
    },
  });
  if (!res.ok) return null;
  return res.json();
}

export default {
  async fetch(request, env) {
    const assetResponse = await env.ASSETS.fetch(request);
    const contentType = assetResponse.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) {
      return assetResponse;
    }

    const supabaseUrl = env.VITE_SUPABASE_URL || env.SUPABASE_URL || FALLBACK_SUPABASE_URL;
    const supabaseKey = env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY || FALLBACK_SUPABASE_ANON_KEY;

    try {
      const reqUrl = new URL(request.url);
      const profileRows = await fetchJson(
        `${supabaseUrl}/rest/v1/profile?id=eq.1&select=sales_name,bio,dealer_name,seo_title,seo_description,share_image_url,logo_url,favicon_url`,
        supabaseKey
      );
      const profile = Array.isArray(profileRows) ? profileRows[0] : null;

      let title =
        profile?.seo_title ||
        (profile?.sales_name ? `${profile.sales_name} · Katalog Mobil Resmi` : 'Katalog Sales Mobil Resmi');
      let description =
        profile?.seo_description ||
        `Konsultasi langsung dengan ${profile?.sales_name || 'sales resmi'}${
          profile?.dealer_name ? ` (${profile.dealer_name})` : ''
        }.`;
      let image = profile?.share_image_url || profile?.logo_url || '';
      const favicon = profile?.favicon_url || '';

      const carMatch = reqUrl.pathname.match(/^\/mobil\/([0-9a-f-]{36})$/i);
      if (carMatch) {
        const carId = carMatch[1];
        const [carRows, photoRows] = await Promise.all([
          fetchJson(
            `${supabaseUrl}/rest/v1/cars?id=eq.${carId}&select=name,category,description`,
            supabaseKey
          ),
          fetchJson(
            `${supabaseUrl}/rest/v1/car_photos?car_id=eq.${carId}&order=is_cover.desc,sort.asc&limit=1&select=url`,
            supabaseKey
          ),
        ]);
        const car = Array.isArray(carRows) ? carRows[0] : null;
        const cover = Array.isArray(photoRows) ? photoRows[0] : null;
        if (car) {
          title = `${car.name} — ${profile?.sales_name || 'Sales Resmi'}`;
          if (car.description) description = car.description;
          if (cover?.url) image = cover.url;
        }
      }

      if (image && image.startsWith('/')) {
        image = `${reqUrl.origin}${image}`;
      }

      if (image) {
        try {
          const imgCheck = await fetch(image, { method: 'HEAD' });
          if (!imgCheck.ok) image = '';
        } catch {
          image = '';
        }
      }
      if (!image) {
        image = profile?.photo_url || `${reqUrl.origin}/images/image_2.png`;
      }

      const metaTags = [
        `<meta name="description" content="${escapeHtml(description)}" />`,
        `<meta property="og:type" content="website" />`,
        `<meta property="og:site_name" content="${escapeHtml(profile?.sales_name || 'Katalog Mobil Resmi')}" />`,
        `<meta property="og:url" content="${escapeHtml(reqUrl.href)}" />`,
        `<meta property="og:title" content="${escapeHtml(title)}" />`,
        `<meta property="og:description" content="${escapeHtml(description)}" />`,
        image ? `<meta property="og:image" content="${escapeHtml(image)}" />` : '',
        image ? `<meta property="og:image:secure_url" content="${escapeHtml(image)}" />` : '',
        `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}" />`,
        `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
        `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
        image ? `<meta name="twitter:image" content="${escapeHtml(image)}" />` : '',
        favicon ? `<link rel="icon" href="${escapeHtml(favicon)}" />` : '',
      ]
        .filter(Boolean)
        .join('\n    ');

      let html = await assetResponse.text();
      html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
      html = html.replace('</head>', `    ${metaTags}\n  </head>`);

      const headers = new Headers(assetResponse.headers);
      headers.delete('content-length');
      headers.set('content-type', 'text/html; charset=utf-8');
      headers.set('cache-control', 'no-cache');
      return new Response(html, {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers,
      });
    } catch {
      return assetResponse;
    }
  },
};
