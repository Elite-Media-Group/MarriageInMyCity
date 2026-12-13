exports.handler = async function(event) {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  try {
    const { city, style, kind } = JSON.parse(event.body || '{}');
    if (typeof city !== 'string' || !city.trim() || city.length > 90 || typeof style !== 'string' || !style.trim() || style.length > 100 || !['vendor','venue'].includes(kind)) return { statusCode: 400, body: JSON.stringify({ error: 'Check location and category' }) };
    const key = process.env.CONTEXT === 'production' && process.env.MIMC_ENABLE_PLACES === 'true' && process.env.GOOGLE_MAPS_API_KEY;
    const label = kind === 'vendor' ? 'vendor' : 'venue';
    if (!key) {
      return { statusCode: 200, body: JSON.stringify({ places: [], note: `Set GOOGLE_MAPS_API_KEY in Netlify to enable live Google Places ${label} tiles.` }) };
    }
    const textQuery = `${style || ('wedding ' + label + 's')} in ${city}`;
    const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.googleMapsUri,places.attributions'
      },
      body: JSON.stringify({ textQuery, pageSize: 9, languageCode: 'en' })
    });
    const data = await response.json();
    if (!response.ok) return { statusCode: response.status, body: JSON.stringify({ error: 'Search temporarily unavailable' }) };
    const places = (data.places || []).map(p => ({
      id: p.id,
      name: p.displayName && p.displayName.text ? p.displayName.text : `Wedding ${label}`,
      address: p.formattedAddress || '',
      googleMapsUri: p.googleMapsUri || '',
      attributions: p.attributions || []
    }));
    return { statusCode: 200, headers: { 'Cache-Control': 'no-store' }, body: JSON.stringify({ places }) };
  } catch (error) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Unable to search local results right now.' }) };
  }
};
