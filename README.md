<!-- Created by Eros -->
# ErosRealisticNPC Lisans Paneli

ErosRealisticNPC plugin'i icin **tamamen bagimsiz** lisans aktivasyon paneli ve API'si. Baska hicbir Eros
urununun (ornegin ErosPvPBot) veritabanini, `.env` dosyasini, HMAC anahtarini ya da Railway projesini
PAYLASMAZ - sifirdan ayri bir servis olarak calisir.

Yigin: Node.js + Express + better-sqlite3 + EJS.

## Kurulum (yerel)

```bash
npm install
cp .env.example .env
# .env dosyasini doldur (asagiya bak)
npm start
```

Panel varsayilan olarak `http://localhost:3000` adresinde acilir.

## .env doldurma

| Degisken | Aciklama |
|---|---|
| `PORT` | Dinlenecek port (varsayilan 3000) |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | Panel giris bilgisi. **Ilk acilista admin kullanicisi otomatik olusturulur** - ayri bir komut calistirmana gerek yok. |
| `SESSION_SECRET` | Oturum cerezini imzalamak icin rastgele uzun bir deger |
| `HMAC_SECRET` | Plugin'deki `LicenseConstants.HMAC_SECRET` ile BIREBIR AYNI olmali. Yeni, rastgele bir deger uret - ErosPvPBot'takini kullanma. |
| `CODE_PREFIX` | Uretilen kodlarin on eki (varsayilan `NPC`, format `NPC-XXXX-XXXX-XXXX`) |
| `DB_PATH` | SQLite dosya yolu |
| `DISCORD_WEBHOOK_URL` | Opsiyonel; ayni deger panelin Ayarlar sayfasindan da girilebilir |

### Admin kullanici neden otomatik olusuyor?

Railway gibi ortamlarda deploy sonrasi ayri bir "seed" komutu calistirmak (konsola erisim, PATH'te `node`
olmamasi vb.) pratikte sikinti cikarabiliyor. Bu yuzden `src/db.js` her baslangicta
`admin_users` tablosunu kontrol eder; tablo bossa ve `.env` icinde `ADMIN_USERNAME`/`ADMIN_PASSWORD`
doluysa, admin kullaniciyi KENDI KENDINE olusturur. Zaten bir admin varsa dokunmaz (parolani silip
uzerine yazmaz). Elle calistirmak istersen `npm run seed-admin` da calisir (ayni mantik, var olan admini
gunceller).

## Railway'e deploy

1. Bu klasoru (ErosRealisticNPC-License) kendi ayri bir Git reposuna koy (ErosPvPBot panelinin reposundan
   FARKLI bir repo/servis olmali).
2. Railway'de **yeni, ayri bir proje** olustur, bu reponu bagla.
3. Railway > Variables kismina `.env.example` icindeki degiskenleri gir (gercek degerlerle).
4. Verinin kalici olmasi icin Railway'de bir Volume olustur ve `DB_PATH`'i o volume'un altina ver
   (orn. `/data/license.db`, volume mount noktasi `/data`). Volume olmadan her redeploy'da veritabani sifirlanir.
5. Start command: `npm start` (Railway `package.json`'daki `main`/`scripts.start`'i otomatik bulur).
6. Deploy olunca Railway sana bir domain verir (orn. `xyz.up.railway.app`) - bunu plugin'deki
   `LicenseConstants.BASE_URL` alanina yaz, ardindan plugin'i `./gradlew buildRelease` ile yeniden derle.

## API (plugin bunlari cagirir)

Tum istekler `X-License-Timestamp` (epoch ms) ve `X-License-Signature` (HMAC-SHA256 hex, `timestamp + "\n" + rawBody`)
basliklariyla imzali olmali; imza/zaman damgasi gecersizse `401` doner.

- `POST /api/activate` `{ product, code, fingerprint, playerName, playerUuid, serverVersion, playerCount, pluginVersion }`
  -> `{ ok, message }` veya `{ ok:false, error: invalid_code|already_used|bad_signature, message }`
- `POST /api/check` `{ product, fingerprint, serverVersion, playerCount, pluginVersion }`
  -> `{ ok:true, active:true|false, message }`
- `POST /api/tamper` `{ product, fingerprint, reason, pluginVersion }` -> `{ ok:true }` (sadece loglar/Discord'a bildirir)

## Panel ozellikleri

- Kod uretme (tek tek veya toplu, not ekleyerek)
- Sunucu listesi: arama/filtreleme, sayfalama, iptal et / yeniden aktif et / not ekle
- Basit audit log (giris, aktivasyon, iptal, tamper bildirimi, kod uretimi)
- Opsiyonel Discord webhook bildirimi (aktivasyon, iptal, tamper)

## Bilinen sinirlamalar

- Tek admin kullanicisi varsayilir (sema birden fazlasina izin verir ama panelde kullanici yonetimi ekrani yok).
- Rate limiting / brute-force korumasi login formunda yok; herkese acik bir sunucuya koyuyorsan onune bir
  reverse proxy / fail2ban benzeri bir sey koymani oneririm.
- CSV disa aktarim yok.
