export const ROLLEN = {
  erfinder: { name: 'Erfinder', tut: 'erfindet Produkte' }, ceo: { name: 'CEO', tut: 'entscheidet und plant' }, seher: { name: 'Zukunft', tut: 'simuliert zwei Zeitlinien' },
  rat: { name: 'Rat', tut: 'streitet um die Idee' }, bauer: { name: 'Bauer', tut: 'baut die App' }, pruefer: { name: 'Prüfer', tut: 'jagt und repariert Fehler' },
  studio: { name: 'Studio', tut: 'macht Website, Posts, Video' }, gehirn: { name: 'Gehirn', tut: 'lernt aus jeder Mission' },
} as const;
export type Rolle = keyof typeof ROLLEN;
export const GENE = { neugier: 'Neugier', kreativ: 'Kreativität', analyse: 'Analyse', mut: 'Mut', geschaeft: 'Geschäftssinn', fuehrung: 'Führung' } as const;
export type Gen = keyof typeof GENE;
export type Dna = Record<Gen, number>;
export type Stil = 'knapp' | 'frech' | 'sachlich' | 'visionär';
export type Agent = { id: string; name: string; rolle: Rolle; dna: Dna; stil: Stil; wesen: string; farbe: string; ep: number; missionen: number; wissen: string[]; eltern: string[]; generation: number; an: boolean };

export type Idee = { name: string; satz: string; zielgruppe: string; problem: string; warumZahlen: string; preis: string; funktionen: string[] };
export type Linie = { titel: string; verlauf: string; geld: number; risiko: number; chance: number };
export type Zukunft = { a: Linie; b: Linie; ueberraschung: string };
export type Rat = { stimmen: { rolle: string; meinung: string; ja: boolean }[]; streit: string; urteil: 'go' | 'bedingt' | 'nogo'; bedingungen: string[] };
export type Plan = { idee: number; begruendung: string; name: string; slogan: string; kern: string; bildschirme: string[]; funktionen: string[]; regeln: string[]; design: string; farben: { grund: string; text: string; akzent: string } };
export type Bericht = { punkte: number; fehler: string[]; warnungen: string[]; geklickt: number; speichert: boolean; echt: boolean };
export type Version = { nr: number; html: string; bericht: Bericht; notiz: string; am: number; von: string; modell: string; kosten?: number; crash?: Crash };
export type Szene = { id: string; name: string; ok: boolean; befunde: string[] };
export type Crash = { am: number; szenen: Szene[] };
export type Studio = { titel: string; unter: string; vorteile: { t: string; s: string }[]; ablauf: string[]; fragen: { f: string; a: string }[]; preis: string; posts: { kanal: string; text: string }[]; video: { bild: string; ton: string }[]; gesicht: { name: string; aussehen: string; stimme: string }; verkauf: string };

export const SCHRITTE = ['idee', 'zukunft', 'rat', 'plan', 'bau', 'pruefung', 'studio', 'lernen'] as const;
export type SchrittId = typeof SCHRITTE[number];
export type Schritt = { stand: 'wartet' | 'laeuft' | 'fertig' | 'fehler'; agent?: string; modell?: string; kosten?: number; von?: number; bis?: number; notiz?: string };
export type Firma = { id: string; name: string; auftrag: string; arena: boolean; am: number; beispiel?: boolean; farbe: string; schritte: Record<SchrittId, Schritt>; ideen?: Idee[]; zukunft?: Zukunft; rat?: Rat; plan?: Plan; versionen: Version[]; aktiv: number; rivale?: Version; studio?: Studio; gelernt?: string[]; /** Firmen, aus denen diese verschmolzen wurde */ eltern?: string[]; /** Wie oft der Doctor sie nach einem Absturz selbst neu gestartet hat */ anlauf?: number };
export type Erinnerung = { id: string; text: string; art: 'lektion' | 'fehler' | 'vorliebe'; staerke: number; am: number; aus: string };
export type Skill = { id: string; name: string; zweck: string; code: string; test: string; ok: boolean; an: boolean; aus: string };
export type Ki = { openrouter: string; groq: string; gemini: string; limit: number; nurGratis: boolean };
export type Satz = { wer: 'ich' | 'er'; text: string };
export type Eintrag = { id: string; am: number; art: 'geheilt' | 'befund' | 'absturz'; was: string; tat: string };
export type Daten = { v: 1; start: boolean; agenten: Agent[]; firmen: Firma[]; erinnerungen: Erinnerung[]; skills: Skill[]; ki: Ki; ausgabe: { tag: string; usd: number; gesamt: number }; siege: Record<string, number>; verbraucht: number; lizenz: string; chats: Record<string, Satz[]>; akte: Eintrag[]; doctor: { auto: boolean } };

export const neueId = () => crypto.randomUUID().slice(0, 8);
export const heute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const leereSchritte = () => Object.fromEntries(SCHRITTE.map(s => [s, { stand: 'wartet' }])) as Record<SchrittId, Schritt>;
export const text = (x: unknown, max = 400) => (typeof x === 'string' ? x : typeof x === 'number' ? String(x) : '').trim().slice(0, max);
export const liste = <T>(x: unknown, f: (y: any) => T, max = 8): T[] => Array.isArray(x) ? x.slice(0, max).map(f) : [];
export const texte = (x: unknown, max = 8, l = 240) => liste(x, y => text(y, l), max).filter(Boolean);
export const farbe = (x: unknown, sonst: string) => /^#[0-9a-f]{6}$/i.test(String(x)) ? String(x) : sonst;
