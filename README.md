# FristRo

FristRo hjælper brugere med at samle dokumenter og holde styr på vigtige frister.

## MVP
- Dokumentindbakke til breve, kvitteringer, abonnementer, gavekort og aftaler.
- Forklaring i almindeligt dansk ved siden af originalteksten.
- Frister skal bekræftes af brugeren, før de behandles som gældende.
- Påmindelsesstruktur til 30, 7 og 1 dag før fristen.
- Privat brugerdata med Supabase Auth og Row Level Security.

## Teknologi
- React + Vite + TypeScript
- Supabase (EU-region, Frankfurt)
- Vercel til hosting

## Lokal udvikling
```bash
npm install
cp .env.example .env
npm run dev
```

Udfyld `.env` med Supabase-projektets URL og publishable key.

## Sikkerhed
Brug aldrig service_role-nøglen i browseren. AI-genererede datoer skal vises som forslag og bekræftes af brugeren. FristRo yder ikke juridisk eller finansiel rådgivning.
