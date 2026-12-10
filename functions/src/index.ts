import { initializeApp } from 'firebase-admin/app';
import { onRequest } from 'firebase-functions/v2/https';

initializeApp();

interface LatLng {
  lat: number;
  lng: number;
}

function decodePolyline(encoded: string): LatLng[] {
  const points: LatLng[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    const dLat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lat += dLat;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    const dLng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lng += dLng;

    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return points;
}

export const api = onRequest(
  {
    cors: true,
    secrets: ['GEMINI_API_KEY', 'GOOGLE_ROUTES_API_KEY'],
  },
  async (req, res) => {
    const path = req.path || '/';

    if (req.method === 'POST' && path.endsWith('/ai-assistant')) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(503).json({ error: 'GEMINI_API_KEY not configured on server.' });
        return;
      }

      const { question, snapshot } = req.body || {};
      if (!question || typeof question !== 'string') {
        res.status(400).json({ error: 'Missing question string.' });
        return;
      }

      const systemPrompt = [
        'You are the RELIEFGRID AI Emergency Operations Assistant.',
        'STRICT GROUNDING RULE: Answer ONLY using the JSON operational snapshot provided below.',
        'NEVER invent inventory counts, vehicle locations, weather observations, or completed deliveries.',
        'If information is missing from the snapshot, explicitly state what is missing.',
        'Keep answers concise, operational, and actionable.',
      ].join(' ');

      try {
        const geminiResp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            apiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: `${systemPrompt}\n\nOPERATIONAL SNAPSHOT:\n${JSON.stringify(
                        snapshot ?? {}
                      )}\n\nOPERATOR QUESTION:\n${question}`,
                    },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.1,
                maxOutputTokens: 512,
              },
            }),
          }
        );

        if (!geminiResp.ok) {
          res.status(502).json({ error: `Gemini upstream error ${geminiResp.status}` });
          return;
        }

        const data = (await geminiResp.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const answer =
          data.candidates?.[0]?.content?.parts?.[0]?.text ??
          'Unable to generate an answer from the current snapshot.';

        res.json({ answer, source: 'GEMINI_API' });
      } catch (err) {
        res.status(500).json({
          error: err instanceof Error ? err.message : 'Gemini request failed',
        });
      }
      return;
    }

    if (req.method === 'POST' && path.endsWith('/routes')) {
      const routesKey = process.env.GOOGLE_ROUTES_API_KEY;
      if (!routesKey) {
        res.status(503).json({ error: 'GOOGLE_ROUTES_API_KEY not configured on server.' });
        return;
      }

      const { origin, destination } = req.body || {};
      if (!origin?.lat || !origin?.lng || !destination?.lat || !destination?.lng) {
        res.status(400).json({ error: 'Valid origin and destination lat/lng required.' });
        return;
      }

      try {
        const gResp = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': routesKey,
            'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.description',
          },
          body: JSON.stringify({
            origin: { location: { latLng: { latitude: origin.lat, longitude: origin.lng } } },
            destination: {
              location: { latLng: { latitude: destination.lat, longitude: destination.lng } },
            },
            travelMode: 'DRIVE',
            computeAlternativeRoutes: true,
          }),
        });

        if (!gResp.ok) {
          res.status(502).json({ error: `Google Routes API error ${gResp.status}` });
          return;
        }

        const payload = (await gResp.json()) as {
          routes?: Array<{
            description?: string;
            polyline?: { encodedPolyline?: string };
          }>;
        };

        const normalized = (payload.routes ?? []).map((r, idx) => ({
          label: r.description || `Google Route ${idx + 1}`,
          waypoints: r.polyline?.encodedPolyline
            ? decodePolyline(r.polyline.encodedPolyline)
            : [origin, destination],
        }));

        res.json({ routes: normalized });
      } catch (err) {
        res.status(500).json({
          error: err instanceof Error ? err.message : 'Routes request failed',
        });
      }
      return;
    }

    res.status(404).json({ error: 'Endpoint not found' });
  }
);
