// Een recept via een link: de server-functie /api/recipe haalt de pagina op en geeft ingrediënten en bereiding als tekst.
import { supabase } from './supabase';

/** Is dit één link (en niets anders)? */
export function asLink(text: string): string | null {
  const t = text.trim();
  return /^https?:\/\/\S+$/i.test(t) ? t : null;
}

export async function fetchRecipeText(url: string): Promise<{ text: string; name: string }> {
  if (!supabase) throw new Error('Een recept via een link werkt pas met een account. Plak de tekst van het recept.');
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Meld je eerst aan om een link te gebruiken. Of plak de tekst van het recept.');
  let res: Response;
  try {
    res = await fetch('/api/recipe', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ url }) });
  } catch {
    throw new Error('Geen verbinding. Probeer het straks opnieuw, of plak de tekst van het recept.');
  }
  const body = (await res.json().catch(() => ({}))) as { text?: string; name?: string; error?: string };
  if (!res.ok || !body.text) throw new Error(body.error ?? 'Ophalen is niet gelukt. Plak de tekst van het recept.');
  return { text: body.text, name: body.name ?? '' };
}
