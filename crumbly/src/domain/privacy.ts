// De privacyverklaring van Crumbly in gewone taal. Staat apart van het scherm zodat de tekst te testen en na te lezen is.
// Klopt iets hier niet meer met wat de app doet (nieuwe dienst, andere bewaartermijn), pas dan ook PRIVACY_UPDATED aan.
// Het account is gedeeld met Recepten, Tuin en Op Pad: wissen gebeurt daarom per mail, niet met een knop.

export const PRIVACY_UPDATED = '6 december 2026';
export const PRIVACY_CONTACT = 'diyprojectsbytuur@gmail.com';

export interface PrivacySection {
  title: string;
  items: string[];
}

export const PRIVACY_INTRO =
  'Crumbly is een app van DIY projects by Tuur voor je zuurdesem. Geen advertenties, geen tracking en niets wordt verkocht. Hieronder staat wat de app bewaart, waar, en wie het kan zien.';

export const PRIVACY_SECTIONS: PrivacySection[] = [
  {
    title: 'wat de app bewaart',
    items: [
      'Je e-mailadres en wachtwoord, om aan te melden. Het wachtwoord wordt versleuteld bewaard. Hetzelfde account werkt ook voor de apps Recepten, Tuin en Op Pad.',
      'Wat je in Crumbly noteert: je starter (naam, startdatum, voedingen, waar hij staat), je recepten, je bakplannen en broden, wanneer je weg bent en je instellingen. Een foto van een brood wordt klein gemaakt (hoogstens 480 pixels) en bewaard bij dat brood.',
      'Je wekkers: het uur en de tekst van de meldingen die je telefoon moet tonen, en het adres van je toestel voor die meldingen (een pushabonnement).',
      'Werk je samen met iemand: wie bij je gezin hoort en de naam waaronder die voedt, of met wie je koppelde.',
    ],
  },
  {
    title: 'waar het staat',
    items: [
      'Op je toestel, zodat de app ook zonder internet werkt.',
      'Bij Supabase, in een datacenter in Ierland (Europese Unie), zodat je gegevens op elk toestel dezelfde zijn.',
      'De web-app komt van Vercel. Zoals bij elke website ziet die server je IP-adres.',
      'Plak je een link van een recept, dan haalt onze server bij Vercel die pagina één keer op om het recept te lezen. De link en de pagina worden niet bewaard.',
      'Meldingen gaan via de pushdienst van je toestel (Apple of Google). Die ziet dat er een melding komt, maar de tekst gaat versleuteld mee.',
      'Maak je een nieuw account, dan krijgt de maker een e-mail met je e-mailadres (verstuurd via Resend), zodat hij weet dat er een nieuwe gebruiker is.',
    ],
  },
  {
    title: 'wie het kan zien',
    items: [
      'Enkel jijzelf, en de leden van je gezin als je er een hebt. Een gezin deelt alles wat in Crumbly staat.',
      'Koppel je met iemand anders, dan ziet die enkel je starter en je voedingen, niet je recepten, broden of instellingen.',
      'De maker beheert de databank en kan er technisch bij, maar kijkt er niet in, tenzij je zelf om hulp vraagt.',
    ],
  },
  {
    title: 'hoelang',
    items: [
      'Zolang je account bestaat.',
      'Wat je verwijdert, verdwijnt meteen uit de app. In de databank blijft het nog als "verwijderd" staan, zodat ook je andere toestellen het weghalen.',
      'Een wekker die voorbij is, wordt na verloop van tijd opgeruimd.',
    ],
  },
  {
    title: 'jouw rechten',
    items: [
      'Inzien en verbeteren kan in de app zelf. Een kopie van alles neem je via Instellingen, bij de reservekopie.',
      'Alles laten wissen: mail naar ' + PRIVACY_CONTACT + ', of tik op de knop hieronder. Je gegevens zijn binnen de maand weg. Het account hoort ook bij de andere apps; zeg erbij als je die wil houden.',
      'Vragen of een klacht: mail naar hetzelfde adres. Je kan ook terecht bij de Gegevensbeschermingsautoriteit (gegevensbeschermingsautoriteit.be).',
    ],
  },
];

export function deletionRequestHref(accountEmail?: string | null): string {
  const subject = 'Mijn Crumbly-gegevens wissen';
  const body = `Ik vraag om mijn gegevens in Crumbly te wissen.${accountEmail ? `\n\nMijn account: ${accountEmail}` : ''}\n\nBehoud mijn account voor de andere apps: ja / nee`;
  return `mailto:${PRIVACY_CONTACT}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
