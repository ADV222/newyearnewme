# Moj dan

Osobni organizator dana: trening, edukacija, posao, obaveze i kalendar. Stranica bez builda, uz mali poslužitelj na Cloudflareu za račune i bazu.

## 1. GitHub

1. Na https://github.com/new napravi repozitorij `newyearnewme`. Odaberi **Private**.
2. Na stranici praznog repozitorija klikni **uploading an existing file**.
3. Raspakiraj zip i povuci **sadržaj** mape `newyearnewme` (mapu `public`, `wrangler.jsonc`, `README.md` i `.gitignore`), pa klikni **Commit changes**.

`wrangler.jsonc` mora biti u korijenu repozitorija, ne u podmapi. Datoteka `.gitignore` je skrivena na Macu (Cmd + Shift + . je prikaže).

Ili iz terminala, u ovoj mapi:

```
git init -b main
git add .
git commit -m "Moj dan"
git remote add origin https://github.com/TVOJE-IME/newyearnewme.git
git push -u origin main
```

## 2. Cloudflare

1. Na https://dash.cloudflare.com otvori **Workers & Pages**, pa **Create application**.
2. Odaberi **GitHub**, dopusti pristup samo ovom repozitoriju i odaberi ga.
3. Ime projekta neka bude `newyearnewme`, isto kao `name` u `wrangler.jsonc`.
4. **Build command** ostavi prazan. **Deploy command** je `npx wrangler deploy`.
5. Klikni **Save and Deploy**. Adresa je oblika `https://newyearnewme.TVOJA-PODDOMENA.workers.dev`.

Svaka promjena na grani `main` nakon toga se objavi sama.

## 3. Mobitel

- iPhone: otvori adresu u Safariju, pa Dijeli i **Dodaj na početni zaslon**.
- Android: u Chromeu izbornik, pa **Instaliraj aplikaciju**.

## 4. Google Drive (po želji)

1. Na https://console.cloud.google.com napravi projekt i uključi **Google Drive API**.
2. U **Google Auth Platform** popuni podatke o aplikaciji. Pod **Audience** odaberi **External** i dodaj račune koji se smiju prijaviti.
3. Pod **Data Access** dodaj `https://www.googleapis.com/auth/drive.metadata.readonly`.
4. Pod **Clients** napravi klijent vrste **Web application**. Pod **Authorized JavaScript origins** upiši adresu iz koraka 2, bez kose crte na kraju.
5. Client ID upiši u `public/js/postavke.js`. **Client secret ne upisuj nigdje.**
6. Na Driveu napravi mapu `Edukacija_videa`, a u njoj podmapu za svaku temu.

## Računi i podaci

- Za korištenje treba račun (e-mail i lozinka). Podaci se sinkroniziraju između uređaja, a bez interneta promjene čekaju na uređaju.
- Baze (Durable Objects sa SQLite) stvaraju se same pri objavi i ograničene su na EU. Svaki korisnik ima svoju bazu.
- Lozinka se ne šalje: preglednik iz nje izvede ključ (PBKDF2-SHA256, 600 000 koraka), a poslužitelj čuva samo njegov posoljeni sažetak.
- E-mail se ne provjerava i aplikacija ne šalje poštu. Zaboravljena lozinka mijenja se kodom za oporavak.
- Kopiju podataka (`Spremi kopiju`) ne stavljaj u repozitorij.

Lokalna proba: `npx wrangler dev --var LOCAL:1`

## Datoteke

- `src/index.js`: poslužitelj (računi, prijava, sinkronizacija)
- `public/js/racun.js`: ekrani za prijavu i račun
- `public/js/spremanje.js`: spremanje i sinkronizacija
- `public/index.html`: stranica
- `public/css/stil.css`: boje i izgled
- `public/js/podaci.js`: popis vježbi, hrane, suplemenata i sportova
- `public/js/savjeti.js`: savjeti tijekom odmora
- `public/js/posao.js`: projekti, ciljevi, zadaci, ploča i vrijeme
- `public/js/postavke.js`: Google Client ID
- `public/_headers`: sigurnosna zaglavlja
- `public/sw.js`: rad bez interneta. Kad dodaš novu datoteku, dopiši je u `FILES`.

Font Geist je pod licencom SIL OFL, vidi `public/fonts/LICENSE.txt`.
