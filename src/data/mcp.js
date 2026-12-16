// MCP eğitimi: modül yapısı. Ders gövdeleri src/content/lessons/mcp-<modül>/<n>.mdx dosyalarındadır.
// Spesifikasyon referansı: MCP 2026-07-28 sürümü (Context7 ile doğrulandı).
export const MCP_MODS = [
  {
    id: 'giris', no: 1, t: "MCP'ye giriş", short: 'Giriş',
    d: 'Neden MCP? Host, istemci ve sunucu; araçlar, kaynaklar ve istemler; JSON-RPC mesajları ve taşıma katmanı.',
    goal: "MCP'nin hangi sorunu çözdüğünü, bileşenlerinin nasıl konuştuğunu ve bir sunucunun yeteneklerini nasıl sunduğunu, protokol mesajlarını okuyabilecek kadar iyi anlamak.",
    out: [
      'N×M entegrasyon sorununu ve MCP\'nin bunu nasıl N+M\'ye indirdiğini açıklayabilmek',
      'Host, istemci ve sunucunun sorumluluklarını ayırt edebilmek',
      'Araç, kaynak ve istem ilkellerini kimin kontrol ettiğine göre sınıflandırabilmek',
      'Bir tools/call isteğini ve yanıtını satır satır okuyabilmek',
      'Claude Code\'a bir MCP sunucusu ekleyip bağlantıyı doğrulayabilmek',
    ],
    L: [
      { t: 'Neden MCP?', min: 10 },
      { t: 'Mimari: host, istemci ve sunucu', min: 12 },
      { t: 'Üç ilkel: araçlar, kaynaklar, istemler', min: 14 },
      { t: 'Protokol: JSON-RPC ve taşıma katmanı', min: 16 },
      { t: 'Lab: ilk MCP sunucunu bağla', min: 15, lab: true },
    ],
    Q: [
      { q: "MCP'nin çözdüğü temel sorun nedir?", o: ['Modellerin eğitim maliyeti', 'Her yapay zeka uygulamasının her araçla ayrı ayrı entegre edilmesi (N×M sorunu)', 'Tokenizer verimliliği', 'GPU bellek yönetimi'], a: 1, e: 'Standart bir protokol, N uygulama ve M araç için N×M özel entegrasyonu N+M uygulamaya indirir.' },
      { q: 'Claude Code, üç MCP sunucusuna bağlıyken kaç MCP istemcisi çalıştırır?', o: ['1', '3', '0', 'Sunucuların sayısına bağlı değildir'], a: 1, e: 'Host, bağlandığı her sunucu için ayrı bir istemci örneği oluşturur; her istemci tek bir sunucuyla konuşur.' },
      { q: 'Hangi ilkel modelin kontrolündedir, yani modelin ne zaman çağıracağına kendisinin karar verdiği işlevlerdir?', o: ['İstemler (prompts)', 'Kaynaklar (resources)', 'Araçlar (tools)', 'Elicitation'], a: 2, e: 'Araçlar model-kontrollüdür; istemler kullanıcı, kaynaklar uygulama kontrollüdür.' },
      { q: 'Bir eğik çizgi komutu (/review gibi) olarak sunulmaya en uygun ilkel hangisidir?', o: ['Araç', 'İstem', 'Kaynak', 'Bildirim'], a: 1, e: 'İstemler kullanıcının bilinçli olarak seçtiği şablonlardır; arayüzlerde genelde eğik çizgi komutu olarak görünür.' },
      { q: 'Yerel bir süreç olarak başlatılan ve stdin/stdout üzerinden konuşan sunucu hangi taşıma katmanını kullanır?', o: ['Streamable HTTP', 'WebSocket', 'stdio', 'gRPC'], a: 2, e: 'stdio taşımasında istemci sunucuyu alt süreç olarak başlatır ve mesajlar satır satır stdin/stdout üzerinden akar.' },
      { q: "2026-07-28 sürümüyle gelen değişiklik hangisidir?", o: ['JSON-RPC yerine GraphQL kullanılması', 'initialize el sıkışması yerine her istekte _meta ile sürüm ve yetenek bildirilmesi', 'Araçların kaldırılması', 'Yalnızca stdio desteklenmesi'], a: 1, e: 'Yeni sürümde protokol durumsuzdur: her istek sürümü ve istemci yeteneklerini _meta içinde taşır; ön keşif için server/discover vardır.' },
      { q: 'Bir MCP sunucusunu ekibin tamamıyla paylaşmak için Claude Code\'da hangi kapsam kullanılır?', o: ['local', 'user', 'project', 'global'], a: 2, e: 'project kapsamı, depoya eklenen .mcp.json dosyasına yazar; ekipteki herkes aynı sunucuları alır.' },
    ],
  },
  { id: 'kullanim', no: 2, t: 'MCP sunucularını kullanmak', short: 'Kullanım', d: 'claude mcp add, kapsamlar (local, project, user), /mcp ve OAuth ile yetkilendirme.', L: [], soon: true, meta: '4 ders · 2 lab' },
  { id: 'populer', no: 3, t: 'Popüler sunucular', short: 'Popüler sunucular', d: 'Context7, Figma, Supabase, Chrome DevTools ve Playwright ile gerçek iş akışları.', L: [], soon: true, meta: '5 ders · 2 lab' },
  { id: 'sunucu-yaz', no: 4, t: 'Kendi sunucunu yaz', short: 'Sunucu yaz', d: 'Python ve TypeScript SDK ile araç, kaynak ve istem tanımla.', L: [], soon: true, meta: '5 ders · 2 lab' },
  { id: 'tasima', no: 5, t: 'Taşıma ve kimlik doğrulama', short: 'Taşıma', d: 'stdio ve Streamable HTTP ayrıntıları, OAuth 2.1 ve yetki kapsamları.', L: [], soon: true, meta: '3 ders · 1 lab' },
  { id: 'guvenlik', no: 6, t: 'Güvenlik ve üretim', short: 'Güvenlik', d: 'En az yetki, salt okunur mod, prompt injection, denetim kaydı ve dağıtım.', L: [], soon: true, meta: '3 ders · 1 sınav' },
];
