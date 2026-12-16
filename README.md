# Yapay zeka mimarisi kursu

Türkçe, kendi hızında ilerlenen, ücretsiz bir yapay zeka mimarisi kursu: matematikten başlayıp transformer'ı kendi elinle yazmaya, LLM'lerin nasıl eğitildiğine, vektör veritabanlarına, RAG sistemlerine ve ajanlara uzanan 23 haftalık bir yol.

**Kursa git:** https://salihakyuz.github.io/AI-Course/

## İçerik

| Modül | Konu | Süre |
|---|---|---|
| 0 | Hazırlık: matematik ve araçlar | 2 hafta |
| 1 | Derin öğrenme temelleri | 3 hafta |
| 2 | Dil işleme temelleri: token, gömme, dizi modelleri | 2 hafta |
| 3 | Transformer mimarisi | 3 hafta |
| 4 | LLM mimarisi | 3 hafta |
| 5 | Yapay zeka eğitimi: ön eğitimden hizalamaya | 3 hafta |
| 6 | Gömme modelleri ve vektör veritabanları | 2 hafta |
| 7 | RAG: erişimle zenginleştirilmiş üretim | 3 hafta |
| 8 | Ajanlar ve üretime alma | 2 hafta |

Her modülde detaylı dersler, çalıştırılabilir kod örnekleri, alıştırmalar ve otomatik puanlanan bir sınav var. Ayrıca:

- **Panel:** çalışma serisi, tamamlanan dersler, sınav ortalaması, haftalık etkinlik grafiği, modül ilerlemesi ve rozetler
- **Tarayıcıda kod alıştırmaları:** Python (NumPy dahil) doğrudan tarayıcıda Pyodide ile çalışır; her alıştırmanın otomatik testleri, ipucu ve çözümü var
- **Etkileşimli dersler:** elle hesaplanmış örnekler, ders içi sorular, "akılda kalsın" özetleri (Modül 3 tamamen zenginleştirildi)
- **Tekrar kartları:** aralıklı tekrar (spaced repetition) ile bütün sınav soruları ve ders kartları
- **MCP eğitimi:** Model Context Protocol'e ayrı bir eğitim yolu; JSON-RPC oyun alanı, Python'da sunucu yazma alıştırması ve Claude Code laboratuvarı
- **Etkileşimli demolar:** attention ısı haritası, örnekleme (temperature, top-p, top-k), metin parçalama (chunking)
- **10 proje**, **final sınavı** (rastgele 20 soru), **kaynaklar** ve ⌘K ile arama

Haftada 10–12 saat ayırmak üzere planlandı. Kod örnekleri Python 3.11+, PyTorch 2.x ve güncel Hugging Face kütüphaneleri içindir.

## Giriş ve ilerleme takibi

- **Derslere erişmek için giriş gerekir:** Google veya GitHub hesabıyla. Giriş yapmamış ziyaretçi her sayfadan `/giris/` sayfasına yönlendirilir; giriş sonrası kaldığı sayfaya döner. Yalnızca giriş ve gizlilik sayfaları herkese açıktır.
- İlerleme (tamamlanan dersler, geçilen alıştırmalar, sınav skorları, proje durumları) [Supabase](https://supabase.com) üzerinde (AB, İrlanda) saklanır ve cihazlar arasında senkronize edilir.
  - Her değişiklik önce tarayıcıya yazılır, 2 saniye sonra buluta gönderilir.
  - Cihazlar arasında çakışmada ders/proje işaretlerinde **en son değişiklik**, sınavlarda **en yüksek skor** kazanır.
  - Çıkış yapınca son değişiklikler buluta gönderilir ve bu tarayıcıdaki ilerleme silinir; sonraki girişte buluttan geri gelir.
  - Yalnızca tarayıcıda tutulan veriler (tekrar kartları, alıştırma kodu, lab adımları) hesap başına ayrı saklanır; aynı tarayıcıdaki başka bir hesap bunları görmez.
  - Hesap menüsünden hesap ve bulut verisi kalıcı olarak silinebilir. Ayrıntılar sitedeki [gizlilik](https://salihakyuz.github.io/AI-Course/gizlilik/) sayfasında.
- **Not:** Site statik olduğu için giriş kapısı tarayıcı tarafında çalışır. Ders içeriği yayınlanan HTML'in içindedir; kapı, içeriği gizli tutmaz, hesap ve ilerleme takibini zorunlu kılar.

## Teknik yapı

[Astro](https://astro.build) ile üretilen statik bir site; etkileşimli parçalar React adaları (islands) olarak yalnızca gerektiğinde yüklenir. Sunucu gerekmez: GitHub Actions her `main` push'unda siteyi derleyip GitHub Pages'e yayınlar.

```
src/
  data/course.js        ana eğitimin modülleri, dersleri, sınav soruları, projeler
  data/mcp.js           MCP eğitiminin modülleri
  data/exercises.js     kod alıştırmaları (başlangıç kodu, testler, çözüm)
  content/lessons/      zenginleştirilmiş dersler (MDX): <modül>/<ders>.mdx
  components/           panel, ders sayfası, sınav, alıştırma, demo bileşenleri
  lib/progress.ts       yerel ilerleme + Supabase senkronu
  pages/                sayfalar ve yönlendirme
public/py-worker.mjs    Python'u (Pyodide) ayrı bir iş parçacığında çalıştıran Web Worker
supabase/schema.sql     bulut senkronu için veritabanı şeması
legacy/index.html       eski tek dosyalık site (yalnızca arşiv, yayınlanmaz)
```

- Bir dersi zenginleştirmek için `src/content/lessons/<modül>/<n>.mdx` dosyası eklemek yeterli; yoksa ders `course.js`'teki içerikle gösterilir.
- Eski `#transformer` gibi bağlantılar yeni adreslere yönlendirilir.
- Bulut senkronu harici kütüphane kullanmaz; Supabase Auth ve REST API'sine doğrudan `fetch` ile bağlanır.
- GitHub girişi **PKCE** akışıyla yapılır; oturum anahtarları adres çubuğunda görünmez.
- Python alıştırmaları kullanıcının tarayıcısında çalışır; kod hiçbir sunucuya gönderilmez. Pyodide ilk kullanımda jsDelivr'den indirilir.

### Güvenlik modeli

- Sayfadaki Supabase anahtarı **publishable (herkese açık)** anahtardır; tek başına hiçbir veriye erişim vermez.
- `progress` tablosunda **Row Level Security** açıktır: her kullanıcı yalnızca `auth.uid() = user_id` olan kendi satırını okuyup yazabilir.
- Giriş yapmamış ziyaretçilerin (`anon`) tabloya ve fonksiyonlara hiç yetkisi yoktur.
- Kayıt başına boyut sınırı 32 KB'dır; buluttan gelen veri ekrana basılmadan önce tür ve değer kontrolünden geçer.
- `service_role` / secret anahtarlar hiçbir zaman sayfada veya depoda yer almaz.

## Yerelde çalıştırma

Node.js 22.23+ gerekir.

```bash
npm install
npm run dev        # http://localhost:4321/AI-Course/
npm run build      # dist/ klasörüne üretim derlemesi
npm run preview    # derlemeyi yerelde sun
```

## Yayınlama

1. GitHub'da depo **Settings → Pages → Source** ayarını **GitHub Actions** yap.
2. `main` dalına her push'ta [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) siteyi derleyip yayınlar.

## Kendi Supabase projenle kurulum

1. Supabase'te yeni proje oluştur (AB bölgesi önerilir). "Enable RLS automatically" açık, "Grant API access to new tables automatically" kapalı olsun.
2. **SQL Editor**'de [`supabase/schema.sql`](supabase/schema.sql) dosyasını çalıştır.
3. GitHub'da **Settings → Developer settings → OAuth Apps** altında uygulama oluştur. Callback URL: `https://<proje>.supabase.co/auth/v1/callback`
4. Supabase'te **Authentication → Sign In / Providers → GitHub**'ı aç, Client ID ve Secret'ı gir.
5. Google için [Google Cloud Console](https://console.cloud.google.com/)'da **APIs & Services → OAuth consent screen**'i (External) doldur, sonra **Credentials → Create credentials → OAuth client ID** ile **Web application** türünde istemci oluştur. **Authorized redirect URIs**'e `https://<proje>.supabase.co/auth/v1/callback` ekle. Client ID ve Secret'ı Supabase'te **Providers → Google**'a gir. **Email** sağlayıcısını kapat.
6. **Authentication → URL Configuration**: Site URL ve Redirect URLs'e sitenin adresini (ve yerel test için `http://localhost:4321/AI-Course/`) ekle.
7. `src/lib/progress.ts` içindeki `SB_URL` ve `SB_KEY` değerlerini kendi projeninkilerle değiştir.

Not: Supabase'in ücretsiz planında 7 gün hiç istek almayan proje duraklatılır; panelden tek tıkla yeniden başlatılabilir.

## Katkı

Hata, yanlış bilgi veya öneri için [issue açabilirsin](https://github.com/salihakyuz/AI-Course/issues).
