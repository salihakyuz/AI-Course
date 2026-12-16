// Tarayıcıda (Pyodide) çalışan kod alıştırmaları; anahtar ders kimliğidir.
// Her test fonksiyonunun belge dizesi (docstring) arayüzde test açıklaması olarak gösterilir.
export const EXERCISES = {
  'transformer-0': {
    file: 'parametre.py',
    task: '<b>Görev:</b> Bir decoder-only transformer\'ın parametre sayısını hesapla. GPT-2 small için yaklaşık 124 milyon çıkmalı.',
    starter: `def blok_parametre(d):
    """Bir transformer bloğundaki ağırlık sayısı (bias ve normlar hariç).
    Attention: W_Q, W_K, W_V, W_O -> her biri d x d
    FFN: d -> 4d -> d (iki matris)
    """
    attention = 0  # TODO
    ffn = 0        # TODO
    return attention + ffn


def parametre_say(V, d, N):
    """Gömme tablosu (V x d; LM head bu tabloyu paylaşır) + N blok."""
    return 0  # TODO


def cikis_sekli(B, T, V):
    """LM head çıktısının şekli (tuple)."""
    return ()  # TODO


p = parametre_say(50257, 768, 12)
print(f"GPT-2 small: {p:,} parametre")
`,
    tests: `def test_blok():
    """blok_parametre(768) = 12 · d² = 7.077.888"""
    got = blok_parametre(768)
    assert got == 7077888, f"beklenen 7.077.888, gelen {got:,}"

def test_gpt2():
    """GPT-2 small (V=50257, d=768, N=12) ≈ 124M parametre"""
    p = parametre_say(50257, 768, 12)
    assert p == 50257 * 768 + 12 * 12 * 768 ** 2, f"gelen {p:,}"

def test_sekil():
    """LM head çıktısı (B, T, V) şeklinde"""
    assert tuple(cikis_sekli(4, 128, 32000)) == (4, 128, 32000)
`,
    solution: `def blok_parametre(d):
    attention = 4 * d * d          # W_Q, W_K, W_V, W_O
    ffn = d * 4 * d + 4 * d * d    # W1: d->4d, W2: 4d->d
    return attention + ffn         # = 12 d²

def parametre_say(V, d, N):
    return V * d + N * blok_parametre(d)

def cikis_sekli(B, T, V):
    return (B, T, V)
`,
    hint: 'Attention\'da 4 tane d×d matris var. FFN\'de d×4d ve 4d×d olmak üzere iki matris var: toplam 8d². Blok başına 4d² + 8d² = 12d².',
  },

  'transformer-1': {
    file: 'attention.py',
    packages: ['numpy'],
    task: '<b>Görev:</b> <code>attention(Q, K, V, mask)</code> fonksiyonunu tamamla: skorları hesapla, √d<sub>k</sub> ile ölçekle, maskeyi uygula, satır bazında softmax al ve değerlerle çarp.',
    starter: `import numpy as np

def softmax(x, axis=-1):
    # Sayısal kararlılık: en büyük değeri çıkarmak sonucu değiştirmez, taşmayı önler
    x = x - x.max(axis=axis, keepdims=True)
    e = np.exp(x)
    return e / e.sum(axis=axis, keepdims=True)


def attention(Q, K, V, mask=None):
    """Q, K: (T, d_k)  V: (T, d_v)  ->  (T, d_v)
    mask: (T, T) bool dizisi; False olan konumlar görülmemeli."""
    d_k = Q.shape[-1]
    scores = None   # TODO 1: Q ile K'nin devriğini çarp, √d_k'ye böl -> (T, T)
    if mask is not None:
        pass        # TODO 2: mask False olan yerlere çok küçük bir sayı (-1e9) yaz
    weights = None  # TODO 3: her satıra softmax uygula
    return None     # TODO 4: ağırlıklarla V'yi çarp


np.random.seed(0)
Q, K, V = np.random.randn(4, 8), np.random.randn(4, 8), np.random.randn(4, 8)
out = attention(Q, K, V)
print("çıktı şekli:", None if out is None else out.shape)
`,
    tests: `import numpy as np

def _ref(Q, K, V, mask=None):
    s = Q @ K.T / np.sqrt(Q.shape[-1])
    if mask is not None:
        s = np.where(mask, s, -1e9)
    s = s - s.max(-1, keepdims=True)
    w = np.exp(s); w /= w.sum(-1, keepdims=True)
    return w @ V

_rng = np.random.default_rng(1)
_Q, _K, _V = _rng.normal(size=(5, 8)), _rng.normal(size=(5, 8)), _rng.normal(size=(5, 3))

def test_sekil():
    """Çıktı (T, d_v) = (5, 3) şeklinde"""
    out = attention(_Q, _K, _V)
    assert out is not None, "fonksiyon None döndürüyor"
    assert out.shape == (5, 3), f"şekil {out.shape}"

def test_deger():
    """Sonuç, referans scaled dot-product attention ile aynı"""
    assert np.allclose(attention(_Q, _K, _V), _ref(_Q, _K, _V)), "değerler farklı: √d_k ölçeklemesini ve softmax eksenini kontrol et"

def test_maske():
    """Nedensel maske: ilk token yalnızca kendine bakar"""
    m = np.tril(np.ones((5, 5), dtype=bool))
    out = attention(_Q, _K, _V, mask=m)
    assert np.allclose(out, _ref(_Q, _K, _V, m)), "maske doğru uygulanmamış"
    assert np.allclose(out[0], _V[0]), "ilk token yalnızca kendi değer vektörünü görmeli"
`,
    solution: `import numpy as np

def softmax(x, axis=-1):
    x = x - x.max(axis=axis, keepdims=True)
    e = np.exp(x)
    return e / e.sum(axis=axis, keepdims=True)

def attention(Q, K, V, mask=None):
    d_k = Q.shape[-1]
    scores = Q @ K.T / np.sqrt(d_k)              # (T, T)
    if mask is not None:
        scores = np.where(mask, scores, -1e9)
    weights = softmax(scores, axis=-1)           # her satır toplamı 1
    return weights @ V                           # (T, d_v)
`,
    hint: '<code>np.where(mask, scores, -1e9)</code> maskelenen konumlara çok küçük bir sayı yazar; softmax bu konumlara ~0 ağırlık verir. Softmax\'ı <code>axis=-1</code> (satırlar) boyunca uygula.',
  },

  'transformer-2': {
    file: 'basliklar.py',
    packages: ['numpy'],
    task: '<b>Görev:</b> Çok başlı attention\'ın şekil dönüşümlerini yaz: <code>(T, d)</code> → <code>(h, T, d/h)</code> ve geri.',
    starter: `import numpy as np

def split_heads(x, h):
    """x: (T, d) -> (h, T, d // h). Her başlık d'nin ardışık bir dilimini alır."""
    T, d = x.shape
    assert d % h == 0, "d, h'ye tam bölünmeli"
    # TODO: önce (T, h, d_k) şekline getir, sonra eksenleri (h, T, d_k) olacak şekilde yer değiştir
    return x


def merge_heads(x):
    """x: (h, T, d_k) -> (T, h * d_k). split_heads'in tersi."""
    # TODO
    return x


x = np.arange(4 * 6).reshape(4, 6)   # T=4 token, d=6
print(split_heads(x, 3).shape)        # (3, 4, 2) olmalı
`,
    tests: `import numpy as np
_x = np.arange(5 * 12).reshape(5, 12).astype(float)

def test_sekil():
    """split_heads(x, 4): (5, 12) -> (4, 5, 3)"""
    s = split_heads(_x, 4).shape
    assert s == (4, 5, 3), f"şekil {s}"

def test_dilim():
    """Başlık 1, her token'ın 3–5. boyutlarını içerir"""
    assert np.array_equal(split_heads(_x, 4)[1], _x[:, 3:6]), "başlık dilimleri yanlış: doğrudan (h, T, d_k)'ye reshape etmek token'ları karıştırır"

def test_geri():
    """merge_heads(split_heads(x)) == x"""
    out = merge_heads(split_heads(_x, 4))
    assert out.shape == _x.shape and np.array_equal(out, _x), "birleştirme sonrası x geri gelmiyor"
`,
    solution: `import numpy as np

def split_heads(x, h):
    T, d = x.shape
    return x.reshape(T, h, d // h).transpose(1, 0, 2)   # (h, T, d_k)

def merge_heads(x):
    h, T, dk = x.shape
    return x.transpose(1, 0, 2).reshape(T, h * dk)       # (T, d)
`,
    hint: '<code>x.reshape(h, T, d // h)</code> şekli doğru verir ama değerleri yanlış dağıtır. Önce <code>reshape(T, h, d_k)</code>, sonra <code>transpose(1, 0, 2)</code>.',
  },

  'transformer-3': {
    file: 'konum.py',
    packages: ['numpy'],
    task: '<b>Görev:</b> Orijinal transformer makalesindeki sinüzoidal konum kodlamasını yaz: çift sütunlara sin, tek sütunlara cos.',
    starter: `import numpy as np

def sinuzoidal(T, d):
    """(T, d) boyutlu sinüzoidal konum kodlaması.
    PE[pos, 2i]   = sin(pos / 10000^(2i/d))
    PE[pos, 2i+1] = cos(pos / 10000^(2i/d))"""
    pe = np.zeros((T, d))
    pos = np.arange(T)[:, None]          # (T, 1)
    i2 = np.arange(0, d, 2)[None, :]     # (1, d/2): 0, 2, 4, ... (yani 2i)
    aci = None                            # TODO: pos / 10000 ** (i2 / d)  -> (T, d/2)
    # TODO: pe[:, 0::2] ve pe[:, 1::2] sütunlarını doldur
    return pe


print(np.round(sinuzoidal(4, 8), 3))
`,
    tests: `import numpy as np, math

def test_sekil():
    """Çıktı (T, d) = (50, 16) şeklinde"""
    assert sinuzoidal(50, 16).shape == (50, 16)

def test_ilk_konum():
    """pos = 0: sin(0) = 0, cos(0) = 1 → [0, 1, 0, 1, …]"""
    pe = sinuzoidal(10, 8)
    assert np.allclose(pe[0, 0::2], 0) and np.allclose(pe[0, 1::2], 1), f"ilk satır {np.round(pe[0], 3)}"

def test_deger():
    """PE[3, 4] = sin(3 / 10000^(4/16)) ve PE[3, 5] = cos(aynı açı)"""
    pe = sinuzoidal(10, 16)
    a = 3 / 10000 ** (4 / 16)
    assert math.isclose(pe[3, 4], math.sin(a), abs_tol=1e-9), f"PE[3, 4] = {pe[3, 4]:.5f}, beklenen {math.sin(a):.5f}"
    assert math.isclose(pe[3, 5], math.cos(a), abs_tol=1e-9), f"PE[3, 5] = {pe[3, 5]:.5f}"
`,
    solution: `import numpy as np

def sinuzoidal(T, d):
    pe = np.zeros((T, d))
    pos = np.arange(T)[:, None]
    i2 = np.arange(0, d, 2)[None, :]
    aci = pos / 10000 ** (i2 / d)
    pe[:, 0::2] = np.sin(aci)
    pe[:, 1::2] = np.cos(aci)
    return pe
`,
    hint: '<code>aci</code> (T, d/2) şeklinde olmalı; broadcasting bunu <code>pos</code> (T, 1) ve <code>i2</code> (1, d/2) şekillerinden otomatik üretir.',
  },

  'transformer-4': {
    file: 'normalizasyon.py',
    packages: ['numpy'],
    task: '<b>Görev:</b> LayerNorm ve Llama tarzı RMSNorm\'u son eksen (d) boyunca yaz.',
    starter: `import numpy as np

def layer_norm(x, gamma, beta, eps=1e-5):
    """Son eksen boyunca: (x - ortalama) / sqrt(varyans + eps), sonra gamma ile çarp, beta ekle."""
    # TODO
    return x


def rms_norm(x, gamma, eps=1e-6):
    """RMSNorm: ortalama ÇIKARILMAZ; yalnızca sqrt(mean(x²) + eps) ile bölünür, sonra gamma ile çarpılır."""
    # TODO
    return x


x = np.array([[1.0, 2.0, 3.0, 4.0]])
print(layer_norm(x, np.ones(4), np.zeros(4)))
`,
    tests: `import numpy as np
_rng = np.random.default_rng(2)
_x = _rng.normal(3, 5, size=(2, 4, 8))   # (B, T, d), ortalama 3, std 5

def test_ln_istatistik():
    """LayerNorm sonrası her token: ortalama ≈ 0, std ≈ 1"""
    y = layer_norm(_x, np.ones(8), np.zeros(8))
    assert np.allclose(y.mean(-1), 0, atol=1e-6), "ortalama 0 değil: son eksen (axis=-1) boyunca normalize et"
    assert np.allclose(y.std(-1), 1, atol=1e-3), "standart sapma 1 değil"

def test_ln_gamma_beta():
    """gamma ölçekler, beta kaydırır"""
    y = layer_norm(_x, np.full(8, 2.0), np.full(8, 0.5))
    assert np.allclose(y.mean(-1), 0.5, atol=1e-6) and np.allclose(y.std(-1), 2, atol=1e-3), "gamma ve beta uygulanmamış"

def test_rms():
    """RMSNorm: kök ortalama kare ≈ 1, ortalama çıkarılmaz"""
    y = rms_norm(_x, np.ones(8))
    assert np.allclose(np.sqrt((y ** 2).mean(-1)), 1, atol=1e-3), "RMS 1 değil"
    assert not np.allclose(y.mean(-1), 0, atol=1e-2), "RMSNorm ortalamayı çıkarmamalı"
`,
    solution: `import numpy as np

def layer_norm(x, gamma, beta, eps=1e-5):
    mu = x.mean(-1, keepdims=True)
    var = x.var(-1, keepdims=True)
    return gamma * (x - mu) / np.sqrt(var + eps) + beta

def rms_norm(x, gamma, eps=1e-6):
    rms = np.sqrt((x ** 2).mean(-1, keepdims=True) + eps)
    return gamma * x / rms
`,
    hint: '<code>keepdims=True</code> kullanırsan ortalama (…, 1) şeklinde kalır ve x\'ten doğrudan çıkarılabilir.',
  },

  'transformer-5': {
    file: 'maske.py',
    packages: ['numpy'],
    task: '<b>Görev:</b> Nedensel maskeyi üret ve naif attention\'ın skor matrisleri için ne kadar bellek gerektiğini hesapla.',
    starter: `import numpy as np

def nedensel_maske(T):
    """(T, T) bool matris: i. satırda yalnızca 0..i sütunları True."""
    # TODO
    return np.ones((T, T), dtype=bool)


def skor_bellegi_gb(T, h, katman, bayt=2):
    """Naif attention'ın bütün skor matrisleri için bellek (GB):
    T × T × h × katman × bayt / 1e9"""
    # TODO
    return 0.0


print(nedensel_maske(4).astype(int))
print(f"8k bağlam: {skor_bellegi_gb(8192, 32, 32):.1f} GB")
`,
    tests: `import numpy as np

def test_maske():
    """Maske alt üçgen: gelecek token'lar False"""
    m = nedensel_maske(5)
    assert m.dtype == bool and m.shape == (5, 5), "maske (5, 5) bool olmalı"
    assert np.array_equal(m, np.tril(np.ones((5, 5), dtype=bool))), "alt üçgen değil"

def test_bellek():
    """8k bağlam, 32 başlık, 32 katman, fp16 ≈ 137 GB"""
    gb = skor_bellegi_gb(8192, 32, 32)
    assert abs(gb - 8192 ** 2 * 32 * 32 * 2 / 1e9) < 1e-6, f"gelen {gb:.2f} GB"

def test_karesel():
    """Bağlam 4 katına çıkınca bellek 16 katına çıkar"""
    a, b = skor_bellegi_gb(4096, 8, 1), skor_bellegi_gb(16384, 8, 1)
    assert a > 0 and abs(b / a - 16) < 1e-9, "bellek T² ile ölçeklenmeli"
`,
    solution: `import numpy as np

def nedensel_maske(T):
    return np.tril(np.ones((T, T), dtype=bool))

def skor_bellegi_gb(T, h, katman, bayt=2):
    return T * T * h * katman * bayt / 1e9
`,
    hint: '<code>np.tril</code> bir matrisin alt üçgenini (köşegen dahil) bırakır, gerisini sıfırlar.',
  },

  'mcp-giris-3': {
    file: 'sunucu.py',
    task: '<b>Görev:</b> Küçük bir MCP sunucusunun mesaj işleyicisini yaz: <code>tools/list</code> ve <code>tools/call</code> isteklerine JSON-RPC 2.0 biçiminde yanıt ver.',
    starter: `TOOLS = [{
    "name": "topla",
    "description": "İki sayıyı toplar",
    "inputSchema": {
        "type": "object",
        "properties": {"a": {"type": "number"}, "b": {"type": "number"}},
        "required": ["a", "b"],
    },
}]


def handle(msg):
    """Bir JSON-RPC 2.0 isteğini (dict) işler ve yanıtı (dict) döndürür."""
    mid, method = msg.get("id"), msg.get("method")

    if method == "tools/list":
        # TODO: {"jsonrpc": "2.0", "id": mid, "result": {"tools": TOOLS}}
        pass

    if method == "tools/call":
        params = msg.get("params", {})
        name, args = params.get("name"), params.get("arguments", {})
        # TODO 1: name "topla" değilse -> protokol hatası: error.code = -32602
        # TODO 2: a veya b eksikse -> araç hatası: result.isError = True ve açıklayıcı bir metin
        # TODO 3: başarılıysa -> result.content = [{"type": "text", "text": str(a + b)}]
        pass

    # Bilinmeyen yöntem: JSON-RPC "Method not found"
    return {"jsonrpc": "2.0", "id": mid, "error": {"code": -32601, "message": f"Bilinmeyen yöntem: {method}"}}


print(handle({"jsonrpc": "2.0", "id": 1, "method": "tools/list"}))
`,
    tests: `def _call(name, args, i=7):
    return handle({"jsonrpc": "2.0", "id": i, "method": "tools/call", "params": {"name": name, "arguments": args}})

def test_list():
    """tools/list, araç listesini result.tools içinde döndürür"""
    r = handle({"jsonrpc": "2.0", "id": 1, "method": "tools/list"})
    assert r.get("jsonrpc") == "2.0" and r.get("id") == 1, "yanıtta jsonrpc ve isteğin id'si olmalı"
    tools = r.get("result", {}).get("tools", [])
    assert tools and tools[0].get("name") == "topla", "result.tools içinde topla aracı olmalı"

def test_call():
    """tools/call topla(2, 3) → content[0].text == "5" """
    r = _call("topla", {"a": 2, "b": 3})
    c = r.get("result", {}).get("content", [])
    assert c and c[0].get("type") == "text", "result.content[0] bir text öğesi olmalı"
    assert float(c[0]["text"]) == 5, f"gelen {c[0].get('text')}"
    assert r.get("id") == 7, "yanıtın id'si isteğin id'siyle aynı olmalı"

def test_eksik_arguman():
    """Eksik argüman → isError: true (model düzeltip yeniden deneyebilsin)"""
    r = _call("topla", {"a": 2})
    res = r.get("result", {})
    assert res.get("isError") is True, "geçersiz argümanlar araç hatası olarak (result.isError) bildirilmeli"
    assert res.get("content"), "hatayı açıklayan bir metin ekle"

def test_bilinmeyen_arac():
    """Bilinmeyen araç → JSON-RPC hatası -32602"""
    r = _call("carp", {"a": 2, "b": 3})
    assert r.get("error", {}).get("code") == -32602, "bilinmeyen araç bir protokol hatasıdır (-32602)"

def test_bilinmeyen_yontem():
    """Bilinmeyen yöntem → JSON-RPC hatası -32601"""
    r = handle({"jsonrpc": "2.0", "id": 3, "method": "resources/yok"})
    assert r.get("error", {}).get("code") == -32601
`,
    solution: `TOOLS = [{
    "name": "topla",
    "description": "İki sayıyı toplar",
    "inputSchema": {
        "type": "object",
        "properties": {"a": {"type": "number"}, "b": {"type": "number"}},
        "required": ["a", "b"],
    },
}]


def handle(msg):
    mid, method = msg.get("id"), msg.get("method")
    ok = lambda result: {"jsonrpc": "2.0", "id": mid, "result": result}
    err = lambda code, m: {"jsonrpc": "2.0", "id": mid, "error": {"code": code, "message": m}}

    if method == "tools/list":
        return ok({"tools": TOOLS})

    if method == "tools/call":
        params = msg.get("params", {})
        name, args = params.get("name"), params.get("arguments", {})
        if name != "topla":
            return err(-32602, f"Bilinmeyen araç: {name}")
        if "a" not in args or "b" not in args:
            return ok({"content": [{"type": "text", "text": "a ve b sayıları gerekli"}], "isError": True})
        return ok({"content": [{"type": "text", "text": str(args["a"] + args["b"])}]})

    return err(-32601, f"Bilinmeyen yöntem: {method}")
`,
    hint: 'Ayrımı hatırla: modelin düzeltebileceği hatalar (eksik argüman) <code>result.isError</code> ile, aracı bulamamak gibi protokol hataları <code>error</code> ile döner.',
  },
};
