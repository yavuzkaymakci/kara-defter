# KARA DEFTER — Oyun Tasarım Dokümanı (GDD)

> Bu dosya, oyunu geliştirecek kişi ve Claude Code için **tek doğru kaynak**tır. Hikaye, sistemler, veri yapıları ve teknik mimari burada tanımlıdır. Bir şey burada yazmıyorsa, mevcut tasarım ruhuna en uygun şekilde karar verilmeli ve bu dosyaya eklenmelidir.

---

## 1. Özet

| Alan | Değer |
|---|---|
| Tür | Hikaye odaklı gerilim / gizem + seçim-sonuç + mini oyunlar |
| Platform | Mobil tarayıcı (iOS Safari + Android Chrome), dikey ekran. PWA olarak ana ekrana eklenebilir. İleride Capacitor ile mağaza uygulamasına çevrilebilir. |
| Dağıtım / Test | Netlify. Tek link ile her telefonda test, kurulum gerekmez. |
| Hedef oturum | 5–15 dakika (bir bölüm ya da birkaç gün) |
| Tema | Sıfırdan zirveye yükseliş, katman katman açılan bir gizem |
| Dil | Türkçe (metinler veri dosyalarında, ileride çoklu dil eklenebilir) |
| Temel his | "Bir bölüm daha." Her bölüm bir cevap verir, iki yeni soru açar. |

**Tek cümlelik özet:** Kaybolan abisinin borcunu 30 gün içinde ödemek zorunda kalan genç bir adam, abisinin bıraktığı, şehrin geleceğini önceden yazan gizemli bir defterin peşinde, şehrin görünmez yöneticilerinin dünyasına adım adım yükselir.

---

## 2. Tasarım İlkeleri (her kararda bunlara bak)

1. **Her cevap yeni bir soru açar.** Hiçbir sır, yerine daha büyük bir sır koymadan kapanmaz.
2. **Seçim "ne yapacağını", mini oyun "ne kadar iyi yaptığını" belirler.** Mini oyun sonucu hikayeyi etkiler.
3. **Geçmiş geri döner.** Önemli seçimler bayrak (flag) olarak saklanır ve bölümler, hatta sezonlar sonra geri döner.
4. **Kimse tamamen güvenilir değildir.** Abi, Kurul, radyodaki ses, defter.
5. **Zaman baskısı hiç bitmez.** Gün sayacı, zamanlı seçimler, defterdeki tarihler.
6. **Her bölüm bir kırılmayla biter.** Bölüm sonları cliffhanger'dır.
7. **Kolay oynanış.** Tek elle, dokunma ve kaydırma ile oynanır. Mini oyunlar 30–90 saniye sürer, kuralları 1 cümlede anlatılabilir.
8. **Hikaye veriden gelir, koddan değil.** Yeni bölüm eklemek için kod değil, JSON yazmak yeterli olmalı.

---

## 3. Dünya ve Hikaye

### 3.1 Mekan
Adı verilmeyen, liman kenti büyük bir Türk şehri. Gece hayatı, eski mahalleler, devasa bir liman, kentsel dönüşüm inşaatları, sisli vapur iskeleleri. Görsel ton: gece, neon, yağmur, sodyum lambası turuncusu, koyu lacivert.

### 3.2 Ana Karakterler

| Karakter | Rol | Sır / Not |
|---|---|---|
| **Oyuncu (varsayılan ad: Ege)** | 22 yaşında, işsiz, abisiyle yaşıyor | Bebeklik fotoğrafının arkasında tanımadığı bir kadının adı var. Kendi geçmişini de bilmiyor. |
| **Kerem** (abi) | 31 yaşında, kayıp | Borç verenlerden kaçıyor. Defteri bir yerden çalmış. Kardeşini korumak için kaybolmuş olabilir ya da onu kullanıyor olabilir. |
| **Kenan "Tilki"** | Borç tahsildarı, kapıya gelen adamların başı | Patronlarından korkuyor. Doğru yaklaşılırsa müttefik olabilir. |
| **Leyla Aras** | Araştırmacı gazeteci | Oyuncuyu takip ediyor. Kurul hakkında dosya hazırlıyor. (Sezon 2'de öldürülür; oyuncunun ona ne kadar yardım ettiği sonucunu değiştirir.) |
| **Rıza Usta** | Limanda ustabaşı | Kayıt dışı konteynerleri biliyor. Sessiz, eski kurt. |
| **Nil** | Çocukluk arkadaşı, mahalle eczanesinde çalışıyor | Oyuncunun tek güvenebileceği insan gibi görünüyor. Defteri saklamayı teklif edebilir. |
| **Mehmet Aksoy** | Kenan'ın patronu, liman işinde büyük isim | Kurul üyesi (Sezon 1'de sadece ima edilir). |
| **Asansördeki Yabancı** | Tek sahnelik gizemli karakter | Oyuncu hakkında her şeyi biliyor. Sorduğu sorunun cevabı Sezon 3'te geri döner. |
| **Nevra Kaya** | Fotoğrafın arkasındaki isim | Kurul'un kurucularından biri, 30 yıl önce kayboldu. (Sezon 1 sonunda sadece adı ortaya çıkar.) |
| **Radyodaki Ses** | Abinin sesi gibi duyuluyor | Sezon 3 sonunda yaşlanmış oyuncunun sesi olduğu ortaya çıkar. |

### 3.3 Kara Defter
- El yazısıyla tutulmuş, eski deri kaplı defter.
- İçinde isimler ve tarihler var. Geçmiş tarihli isimler o gün ya kaybolmuş ya da bir anda servet sahibi olmuş.
- Son sayfada oyuncunun adı ve **30 gün sonrasının** tarihi yazıyor.
- Oyun içinde bir "Defter" ekranı vardır: oyuncu keşfettikçe isimler, tarihler ve notlar açılır (koleksiyon + ipucu panosu işlevi görür).

### 3.4 Gizem Katmanları (Sezon yapısı)

| Katman | Sezon | Ana Soru | Sezon Sonu Kırılması |
|---|---|---|---|
| 1. Hayatta Kalmak | Sezon 1 (MVP) | Abim nerede, borcu nasıl öderim? | Abi kaçırılmamış, kaçıyor. Limandaki konteynerde 40 yıllık tapu kayıtları ve oyuncunun bebeklik fotoğrafı var; arkasında "Nevra Kaya" yazıyor. |
| 2. Kurul | Sezon 2 | Defterdeki isimler kim, şehri kim yönetiyor? | Defterdeki tarihler tahmin değil, emir. Ama son sayfaları Kurul yazmamış ve Kurul da korkuyor. |
| 3. Yazar | Sezon 3 | Son sayfaları kim yazıyor? | Radyodaki ses abinin değil, yaşlanmış oyuncunun. |
| 4. Döngü | Final | Bu bir döngü mü, biri beni mi kullanıyor? | Birden fazla son (bkz. 3.6). |

> MVP yalnızca **Sezon 1**'i içerir. Ancak bayrak sistemi Sezon 2–4'ü destekleyecek şekilde kurulmalıdır.

### 3.5 Sezon 1 — Bölüm Planı (30 gün)

Her bölüm: hikaye sahneleri + 1–3 önemli seçim + 0–2 mini oyun + cliffhanger. Bölümler arasında **Gün Merkezi (Hub)** üzerinden serbest günler oynanır (bkz. 5.2).

**Bölüm 1 — Kapıdaki Adamlar (Gün 1)**
- Sabah. Kerem yok, telefonu kapalı. Kapıya Kenan ve iki adamı gelir: Kerem'in borcu **750.000 TL**, artık senin. 30 gün.
- **Seçim 1 (zamanlı, 8 sn):** Yalvar / Meydan oku / Pazarlık et
  - Yalvar → Kenan küçümser, `kenan_trust -5`, `heat +0`
  - Meydan oku → bir tokat, `rep_street +5`, `kenan_trust +5` (saygı duyar), `heat +10`
  - Pazarlık → ilk 7 günde faiz yok, `kenan_trust +10`, flag `deal_with_kenan`
- Kerem'in odası: defter ve radyo bulunur. Son sayfada oyuncunun adı.
- Gece radyo kendiliğinden açılır: abinin sesi, "Defteri onlara verme. Hiçbir şeye inanma, benim söylediklerime bile." Kaydın sonunda gelecekten bir tarih.
- **Cliffhanger:** Radyo kapanır. Pencerenin karşısındaki çatıda bir siluet.
- Mini oyun: yok (eğitim için sadece seçim mekaniği).

**Bölüm 2 — Defter (Gün 2–3)**
- Defterdeki geçmiş tarihli ilk isim: **Hasan Usta**, mahallenin eski tamircisi, 2 yıl önce kayboldu. Dükkânı hâlâ kapalı.
- Mini oyun: **Kilit Açma** (dükkânın kapısı). Sonuç: başarı → Hasan'ın gizli çekmecesi bulunur (ipucu: bir konteyner numarasının ilk iki hanesi); kısmi → çekmece bulunur ama ses çıkar, `heat +10`; başarısız → içeri girilemez, ipucu Bölüm 6'da başka yoldan gelir.
- **Seçim 2 (kritik, uzun vadeli):** Defteri nereye saklarsın?
  - Evde → flag `notebook_home` (Bölüm 6'da ev basılır, defter tehlikeye girer)
  - Nil'e ver → flag `notebook_nil` (Nil tehlikeye girer; Sezon 2'de Nil'in durumu bunu yansıtır)
  - Sayfaları bölüp iki yere sakla → flag `notebook_split` (güvenli ama bazı ipuçları geç açılır)
- **Cliffhanger:** Hasan'ın dükkânının duvarında, yeni yazılmış: "SIRA SENDE."

**Bölüm 3 — Liman (Gün 4–8)**
- İş aramak zorunlu. Rıza Usta limanda gündelik iş verir.
- Mini oyun: **Yük Yerleştirme** (ana para kaynağı, Hub'da tekrar oynanabilir).
- Rıza bir gece "kayıt dışı vardiya" teklif eder: 3 kat para, soru sormak yok.
- **Seçim 3:** Kabul et / Reddet / Kabul et ama gizlice konteynerlere bak
  - Kabul → `money +` yüksek, flag `night_shift`, `heat +5`
  - Reddet → `rizza_trust +5` (şaşırır, saygı duyar), daha az para
  - Gizlice bak → **Gizlenme** mini oyunu; başarı → bir konteynerde Kerem'in ceketini bulursun (flag `found_jacket`); başarısız → Rıza seni görür, `rizza_trust -15`, flag `rizza_suspicious`
- **Cliffhanger:** Telefonuna bilinmeyen numaradan bir fotoğraf gelir: sen, dün gece, limanda.

**Bölüm 4 — Gölge (Gün 9–12)**
- Birinin seni takip ettiğini fark edersin.
- **Seçim 4:** Kaç / Takipçiyi yakala / Ters takip et
  - Kaç → **Kaçış** mini oyunu
  - Yakala → kısa **Refleks** sahnesi
  - Ters takip → **Takip** mini oyunu (fark edilmeden izle)
- Hepsi aynı gerçeğe çıkar, ama farklı ilişki puanlarıyla: takipçi Kenan'ın adamı değil, gazeteci **Leyla Aras**. Kurul diye bir yapıdan bahseder, kanıt ister.
- **Seçim 5:** Leyla'ya güven ve defteri anlat / Bir şey söyleme / Ona yalan söyle ve onu kullan
  - Flag'ler: `leyla_ally` / `leyla_neutral` / `leyla_used` (Sezon 2'de Leyla'nın ölümünün koşulları ve oyuncunun eline geçen dosya buna bağlıdır)
- **Cliffhanger:** Leyla gitmeden önce: "Abin bana da ulaştı. 3 hafta önce. Senin için bir şey bıraktı ama sana vermemi yasakladı."

**Bölüm 5 — Masa (Gün 13–17)**
- Kenan, borcun bir kısmını silmek için seni bir yeraltı kumar masasına bilgi toplamaya gönderir.
- Mini oyun: **Pazarlık / Blöf** (karşı tarafın sabır çubuğunu okuyup doğru anda teklif).
- Masada Mehmet Aksoy'u görürsün. Konuşmalardan "masadaki on üç sandalye" diye bir şey duyarsın (Kurul'a ilk ima).
- **Seçim 6:** Duyduklarını Kenan'a anlat / Kendine sakla / Mehmet Aksoy'a kendini tanıt
  - Aksoy'a tanıtmak → flag `met_aksoy`, `heat +15`, Sezon 2'de Kurul'a daha erken erişim
- **Cliffhanger:** Eve döndüğünde radyo açık. Yeni mesaj: "18'inde gece 23.40. Yedi dakika. Hasan'ın evine git."

**Bölüm 6 — Karanlık Gece (Gün 18)**
- Tam 23.40'ta bütün şehrin elektriği 7 dakikalığına kesilir.
- Oyuncunun konumu: Hasan'ın evi. Aynı anda (flag `notebook_home` ise) kendi evinin basıldığı haberi gelir.
- Mini oyun: **Karanlıkta Kilit Açma** (süreli, ekran karanlık, el feneri dairesi ile).
- Başarı → Hasan'ın evinde konteyner numarasının devamını bulursun. Başarısız → numaranın yalnızca yarısı.
- `notebook_home` ise: defterin birkaç sayfası çalınır (flag `pages_stolen`). `notebook_nil` ise: Nil'i aramak gerekir, Nil'in sesi korkmuş ama iyi. `notebook_split` ise: kayıp yok.
- **Cliffhanger:** Elektrik geldiğinde haberlerde: o yedi dakikada şehirde üç kişi kayboldu. Üçünün de adı defterde, bugünün tarihiyle.

**Bölüm 7 — Asansör (Gün 20)**
- Bir iş için girdiğin plazada asansör arızalanır. 20 dakika bir yabancıyla mahsur kalırsın.
- Yabancı hayatın hakkında her şeyi bilir. Tek bir soru sorar: **"Bir gün ya kardeşini ya da bu şehri kurtarabilirsin. Hangisi?"**
- **Seçim 7 (zamanlı, 15 sn, geri dönüşsüz):** Kardeşim / Şehir / Cevap vermem
  - Flag `elevator_answer` = `brother` | `city` | `silence` (Sezon 3 ve finalde geri döner)
- Asansör açılır; yabancı yoktur. Güvenlik kamerasında asansöre tek başına bindiğin görünür.
- **Cliffhanger:** Cebinde, kimsenin koyduğunu görmediğin bir vapur bileti: "03.00 — İsim: Ege."

**Bölüm 8 — Sinyal (Gün 22–25)**
- Radyodan gelen mesajlar bozuk. Doğru frekansı yakalamak gerekir.
- Mini oyun: **Frekans Yakalama** (kadranı çevirip parazit içinden sinyali bulma).
- Mesaj: Kerem'in sesi, konteyner numarasını tamamlar. Ama konuşmanın arasında bir an, ses Kerem'in sesine hiç benzemez (ileriki kırılma için tohum).
- İsteğe bağlı yan olay: **Varmayan Vapur** (Bölüm 7'deki bilet). Gidersen: vapur kalkar, sis, iskeleye yanaşmaz, 20 dakika sonra kalktığı iskeleye geri döner. Yolcuların hepsi defterdeki isimler. Hiçbiri konuşmaz. Flag `took_ferry`.
- **Cliffhanger:** Kenan arar: "Patron süreyi kısalttı. 5 günün kaldı."

**Bölüm 9 — Hesap Günü (Gün 26–30)**
- İki paralel hedef: borcu kapatmak ve konteyneri açmak.
- Para durumu ve flag'lere göre gün 30 sonu dallanır:
  - **Borç tam ödendi** → Kenan seni artık "iş ortağı" olarak görür.
  - **Borç eksik + `deal_with_kenan`/yüksek `kenan_trust`** → Kenan süre verir, karşılığında bir iyilik ister (Sezon 2'ye bağ).
  - **Borç eksik + düşük güven** → Kaçış sahnesi (Kaçış mini oyunu), şehrin öbür ucunda saklanırsın.
  - **Defteri teslim et** → Borç silinir, ama radyo susar ve bazı ipuçları sonsuza dek kaybolur (flag `gave_notebook`, zor mod).
- Konteyner açılır (limanda, gece, Gizlenme mini oyunu; `rizza_trust` yüksekse Rıza kapıyı açar, mini oyun atlanır).
- İçinde: şehrin 40 yıllık tapu kayıtları, eski fotoğraflar (bazı yüzler bugün Kurul üyesi) ve oyuncunun **bebeklik fotoğrafı**. Arkasında: **"Nevra Kaya"**.
- Kerem'den bir not: "Beni arama. Seni korumak için kaçıyorum. Onlardan değil. Senden."
- **SEZON 1 FİNALİ.**

### 3.6 Finaller (Sezon 4 için not, MVP'de yok)
Defteri yakmak / defterin yazarı olmak / Kerem ile şehri terk etmek / Kurul'un başına geçip döngüyü sürdürmek. Hangi sonların açılacağı birikmiş flag'lere ve ilişki puanlarına bağlıdır.

### 3.7 Tuhaf Olaylar (Yan Görevler)
Hub'dan rastgele ya da koşula bağlı tetiklenen kısa sahneler. Her biri ana gizemle bir bağ taşır.

| Olay | Tetik | Bağ |
|---|---|---|
| Kayıtsız Hasta | Gün 10+ , hastaneye gidiş | Sadece oyuncunun adını söylüyor. Sezon 3'te kim olduğu açılır. |
| Sır Müzayedesi | `rep_street >= 30` | İnsanlar sırlarını açık artırmaya çıkarıyor. Bir dosyada oyuncunun adı. |
| İkizin | Gün 15+ | Seninle aynı adı taşıyan, yaptığın işleri senden önce yapan biri. |
| Varmayan Vapur | Bölüm 7 bileti | Bkz. Bölüm 8. |
| Ölü Gazeteci | Sezon 2 | Leyla. Sonucu Bölüm 4 seçimine bağlı. |

MVP'de en az **2 tuhaf olay** (Kayıtsız Hasta, İkizin) olmalı.

---

## 4. Oyun Döngüsü

```
Hikaye Sahnesi → Seçim → (Mini Oyun) → Sonuç → Kaynak/İlişki Değişimi → Hub (serbest gün) → Sonraki Bölüm
```

- **Mikro döngü (1–3 dk):** Bir sahne, bir seçim, belki bir mini oyun.
- **Orta döngü (10–15 dk):** Bir bölüm ya da birkaç Hub günü.
- **Makro döngü:** 30 günlük sezon; borç, gizem, yükseliş.

---

## 5. Sistemler

### 5.1 Değişkenler (Stats)

| Değişken | Aralık | Açıklama |
|---|---|---|
| `money` | 0+ (TL) | Borç ödemek, rüşvet, ekipman, Hub yatırımları |
| `debt` | başlangıç 750000 | Gün 30'da kontrol edilir |
| `day` | 1–30 | Gün sayacı, her Hub aksiyonu zaman harcar |
| `rep_street` | 0–100 | Sokak itibarı, kapıları açar |
| `heat` | 0–100 | Dikkat çekme. 70+ tehlikeli olaylar tetikler; 100 = baskın / yakalanma sahnesi |
| `energy` | 0–3 | Günlük aksiyon hakkı (her gün 3) |
| İlişki puanları | -100–100 | `kenan_trust`, `leyla_trust`, `rizza_trust`, `nil_trust` |

### 5.2 Gün Merkezi (Hub)
Bölümler arası serbest günler. Her gün 3 enerji. Aksiyonlar:
- **Limanda çalış** (1 enerji) → Yük Yerleştirme mini oyunu → para
- **Bilgi topla** (1 enerji) → mahalle/şehir ipucu, bazen tuhaf olay tetikler
- **Defteri incele** (1 enerji) → yeni isim ya da not açar (koşullu)
- **Kenan'a ödeme yap** (0 enerji)
- **Dinlen** (tüm enerji) → `heat -10`
- **Radyoyu dinle** (gece, 0 enerji) → koşula bağlı mesaj

Belirli günlerde Hub otomatik olarak bir sonraki bölüme geçer (bölüm başlangıç günleri sabittir).

### 5.3 Bayraklar (Flags) ve Gecikmeli Sonuçlar
- Tüm önemli seçimler `flags` sözlüğüne yazılır (string → boolean | string | number).
- Sahne metinleri ve seçenekler koşullara bağlı olarak değişebilir.
- Önemli bir seçim yapıldığında ekranda kısa bir bildirim çıkar: **"Bu seçim hatırlanacak."** (Telltale tarzı.)
- Geri dönen bir seçimde: **"Hatırlıyor musun? Gün 4'te..."** şeklinde kısa bir hatırlatma gösterilir.

### 5.4 Zamanlı Seçimler
- Bazı seçimlerde geri sayım çubuğu vardır.
- Süre dolarsa `timeoutChoice` seçilir (genelde "sessiz kal" ya da en kötü seçenek).
- Ekran hafifçe titrer, kalp atışı sesi (gerilim).

### 5.5 Kayıt Sistemi
- Otomatik kayıt: her sahne geçişinde.
- 3 kayıt yuvası.
- Bölüm başına "kontrol noktası": oyuncu bir bölümü yeniden oynayabilir (farklı seçimleri görmek için).

---

## 6. Mini Oyunlar

**Ortak kurallar:**
- 30–90 saniye.
- Kurallar tek cümlelik bir ipucu ile anlatılır.
- Zorluk parametresi alır (`difficulty: 1–5`).
- Sonuç her zaman 3 kademeden biridir: `fail` | `partial` | `success`. Hikaye bu üç sonuca göre dallanır.
- Başarısızlık oyunu bitirmez, sadece hikayede daha zor bir yola sokar. (Game over yok, sonuç var.)
- Ortak bir `MiniGameHost` bileşeni üzerinden çalışır: `onComplete(result: 'fail' | 'partial' | 'success', score: number)`.

| # | Ad | Mekanik | Kullanıldığı yer | MVP |
|---|---|---|---|---|
| 1 | **Kilit Açma** | Daire şeklindeki kilitte, dönen bir göstergeyi doğru bölgede dokunarak durdurmak. 3–5 pim. | Bölüm 2, 6 | ✅ |
| 2 | **Yük Yerleştirme** | Izgaraya düşen konteyner bloklarını sürükleyip yerleştirmek, süre dolmadan gemiyi doldurmak. | Bölüm 3, Hub | ✅ |
| 3 | **Kaçış** | Sonsuz koşu tarzı, 3 şerit, sola/sağa kaydırarak engellerden kaçmak, belirli mesafeye ulaşmak. | Bölüm 4, 9 | ✅ |
| 4 | **Gizlenme** | Izgara tabanlı, sıra tabanlı ilerleme; devriyelerin görüş konilerine girmeden hedefe ulaşmak. | Bölüm 3, 9 | ✅ |
| 5 | **Pazarlık / Blöf** | Karşı tarafın "sabır" ve "ilgi" çubukları dalgalanır; doğru anda teklif butonuna basmak. 3 tur. | Bölüm 5 | ✅ |
| 6 | **Frekans Yakalama** | Kadranı parmakla çevirmek; sinyal gücü göstergesi ve parazit sesi ile doğru frekansı bulup belirli süre tutmak. | Bölüm 8 | ✅ |
| 7 | **Takip** | Hedefi ekranın içinde tutarken çok yaklaşmamak (mesafe çubuğu). | Bölüm 4 | Sonra |
| 8 | **Sorgu** | Karşı tarafın ifadeleri arasında çelişki bulup işaretlemek. | Sezon 2 | Sonra |
| 9 | **Belge Tespiti** | İki belge arasındaki farkları bulmak. | Sezon 2 | Sonra |
| 10 | **Şifre Çözme** | Sembol-harf eşleştirme. | Sezon 3 | Sonra |

> MVP'de 7 numaralı **Takip** yerine Bölüm 4'te Kaçış veya basit bir refleks sahnesi kullanılabilir.

---

## 7. UI / UX

### 7.1 Ekranlar
1. **Ana Menü:** Devam Et, Yeni Oyun, Bölümler, Ayarlar. Arka planda yağmurlu şehir silueti.
2. **Hikaye Ekranı:**
   - Üstte: Gün sayacı, para, borç (kısaltılmış), heat göstergesi.
   - Ortada: arka plan görseli (MVP'de gradyan + basit silüet/ikon yeterli), konuşan karakterin adı.
   - Altta: metin kutusu (daktilo efekti, dokununca tamamlanır).
   - Seçimler: büyük, başparmakla kolay dokunulan butonlar (en az 56px yükseklik), zamanlı seçimlerde üstte geri sayım çubuğu.
3. **Hub Ekranı:** Günün aksiyonları kart şeklinde, enerji göstergesi, bir sonraki bölüme kalan gün.
4. **Defter Ekranı:** Sayfa çevirme hissi; isimler, tarihler, oyuncunun notları, açılmamış girişler bulanık.
5. **İlişkiler Ekranı:** Karakter kartları ve güven seviyesi (sayı değil, "Güvenmiyor / Temkinli / Güveniyor" gibi etiketler).
6. **Mini Oyun Ekranı:** Tam ekran, üstte tek cümlelik kural, 3-2-1 başlangıç.
7. **Bölüm Sonu Ekranı:** Bu bölümde yapılan önemli seçimler ve "diğer oyuncuların %X'i bunu seçti" (MVP'de sahte/statik değer veya kapalı).

### 7.2 Görsel Stil
- Koyu tema. Renkler: arka plan `#0B0F1A`, yüzey `#151B2B`, vurgu sodyum turuncusu `#F2994A`, tehlike `#E5484D`, metin `#E6E8EE`, ikincil metin `#8A93A6`.
- Tipografi: başlıklarda dar, sert bir font (örn. *Oswald*), metinde okunaklı bir sans (örn. *Inter*). Defter için el yazısı hissi veren bir font.
- Animasyonlar: yumuşak geçişler, metin daktilo efekti, gerilim anlarında hafif ekran titremesi ve titreşim (haptics).

### 7.3 Ses (MVP sonrası, ama mimaride yer olmalı)
Yağmur ambiyansı, radyo paraziti, kalp atışı (zamanlı seçim), mini oyun efektleri. `SoundManager` arayüzü baştan kurulmalı, ses dosyaları sonra eklenebilir.

---

## 8. Teknik Mimari

### 8.1 Teknoloji Seçimi
Oyun **mobil öncelikli bir web uygulaması (PWA)** olarak geliştirilir ve **Netlify** üzerinden yayınlanır. Test edenler sadece linke tıklar; uygulama mağazası, Expo veya kurulum gerekmez.

| Katman | Seçim | Neden |
|---|---|---|
| Build aracı | **Vite + TypeScript** | Hızlı geliştirme, statik çıktı (Netlify'a doğrudan) |
| UI | **React** | Hikaye, Hub, Defter gibi ekranlar için bileşen yapısı |
| Navigasyon | Basit ekran durumu (store içinde `screen` alanı) veya `react-router` (hash modu) | Tek sayfa, Netlify'da yönlendirme ayarı gerektirmez |
| Durum yönetimi | `zustand` + `persist` (localStorage) | Hafif, kayıt sistemi hazır |
| Animasyon | `framer-motion` | Ekran geçişleri, metin ve buton animasyonları |
| Mini oyunlar | **HTML5 Canvas 2D** + Pointer Events | 60 fps, dokunmatik uyumlu, harici motor gerekmez. Her mini oyun kendi `requestAnimationFrame` döngüsüne sahip bir sınıf + React sarmalayıcı |
| Titreşim | `navigator.vibrate` (Android; iOS desteklemez, sessizce atlanır) | Gerilim anları |
| Ses | Web Audio API / `howler` | Sonra. iOS'ta ilk dokunuştan sonra ses kilidini açma gerekir |
| PWA | `vite-plugin-pwa` | Ana ekrana ekle, tam ekran, çevrimdışı oynanış |
| Test | `vitest` | Hikaye motoru ve mini oyun mantığı |
| Dağıtım | **Netlify** (GitHub bağlantılı otomatik deploy) | Her push'ta güncel link; her dal (branch) için ayrı önizleme linki |

**Mobil web için zorunlu ayarlar:**
- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">`
- Yükseklik için `100dvh` kullan (iOS adres çubuğu sorunu), `env(safe-area-inset-*)` ile çentik desteği.
- Oyun alanında `touch-action: none`, `overscroll-behavior: none`, `user-select: none`, `-webkit-tap-highlight-color: transparent` (çekerek yenileme, metin seçme, çift dokunma zoom'u engellenir).
- Canvas'ları `devicePixelRatio` ile ölçekle (keskin görüntü).
- Masaüstünde açılırsa oyun ortada, telefon genişliğinde (max ~430px) bir çerçevede gösterilir.

### 8.2 Klasör Yapısı
```
kara-defter/
├── index.html
├── netlify.toml              # build komutu ve yayın klasörü
├── vite.config.ts            # vite-plugin-pwa ayarları
├── public/                   # ikonlar, manifest görselleri
├── src/
│   ├── main.tsx
│   ├── App.tsx               # ekran yönlendirme
│   ├── screens/
│   │   ├── MainMenu.tsx
│   │   ├── StoryScreen.tsx
│   │   ├── HubScreen.tsx
│   │   ├── NotebookScreen.tsx
│   │   ├── RelationsScreen.tsx
│   │   ├── MiniGameScreen.tsx
│   │   └── DebugPanel.tsx    # bkz. 8.6
│   ├── engine/               # Hikaye motoru (UI'dan bağımsız, saf TypeScript)
│   │   ├── types.ts
│   │   ├── conditions.ts     # Koşul değerlendirici
│   │   ├── effects.ts        # Etki uygulayıcı
│   │   ├── storyEngine.ts    # Düğüm geçişleri
│   │   └── validator.ts      # Hikaye verisini doğrulayan araç
│   ├── state/
│   │   └── gameStore.ts      # zustand store + persist
│   ├── minigames/
│   │   ├── MiniGameHost.tsx  # ortak canvas sarmalayıcı, geri sayım, sonuç ekranı
│   │   ├── core/             # oyun döngüsü, dokunma girişi, dpr ölçekleme yardımcıları
│   │   ├── lockpick/
│   │   ├── cargo/
│   │   ├── escape/
│   │   ├── stealth/
│   │   ├── negotiation/
│   │   └── frequency/
│   ├── components/           # TextBox, ChoiceButton, StatBar, TimerBar...
│   ├── theme/                # renkler, fontlar, spacing
│   └── audio/                # SoundManager (başta boş implementasyon)
├── content/
│   └── season1/
│       ├── chapter01.json
│       ├── ...
│       ├── chapter09.json
│       ├── hub_events.json   # tuhaf olaylar ve Hub olayları
│       └── notebook.json     # defter girişleri
├── scripts/
│   └── validate-story.ts     # npm run validate
└── __tests__/
```

### 8.3 Hikaye Veri Şeması (TypeScript)
```ts
// src/engine/types.ts

export type StatKey = 'money' | 'debt' | 'day' | 'rep_street' | 'heat' | 'energy';
export type RelationKey = 'kenan_trust' | 'leyla_trust' | 'rizza_trust' | 'nil_trust';

export type Condition =
  | { type: 'stat'; key: StatKey; op: '>=' | '<=' | '==' | '>' | '<'; value: number }
  | { type: 'relation'; key: RelationKey; op: '>=' | '<=' | '==' | '>' | '<'; value: number }
  | { type: 'flag'; key: string; equals?: string | number | boolean; exists?: boolean }
  | { type: 'all'; conditions: Condition[] }
  | { type: 'any'; conditions: Condition[] }
  | { type: 'not'; condition: Condition };

export type Effect =
  | { type: 'stat'; key: StatKey; add?: number; set?: number }
  | { type: 'relation'; key: RelationKey; add: number }
  | { type: 'flag'; key: string; value: string | number | boolean }
  | { type: 'notebook'; entryId: string }          // defterde giriş aç
  | { type: 'remember'; text: string }             // "Bu seçim hatırlanacak" bildirimi
  | { type: 'advanceDay'; days: number }
  | { type: 'haptic'; style: 'light' | 'heavy' | 'warning' };

export interface Choice {
  id: string;
  text: string;
  conditions?: Condition[];     // sağlanmazsa seçenek gizlenir
  lockedHint?: string;          // koşul sağlanmazsa gizlemek yerine kilitli göster
  effects?: Effect[];
  next: string;                 // hedef düğüm id
}

export interface MiniGameStep {
  type: 'lockpick' | 'cargo' | 'escape' | 'stealth' | 'negotiation' | 'frequency';
  difficulty: 1 | 2 | 3 | 4 | 5;
  params?: Record<string, unknown>;
  outcomes: { success: string; partial: string; fail: string }; // düğüm id'leri
  skipIf?: Condition[];         // örn. rizza_trust yüksekse atla
  skipTo?: string;
}

export interface TextVariant {
  conditions: Condition[];
  text: string;
}

export interface StoryNode {
  id: string;                   // "c01_door_arrival"
  speaker?: string;             // karakter id'si veya null (anlatıcı)
  text: string;
  textVariants?: TextVariant[]; // koşula göre değişen metin (ilk eşleşen kullanılır)
  background?: string;          // arka plan anahtarı
  mood?: 'calm' | 'tense' | 'danger' | 'mystery';
  onEnter?: Effect[];
  choices?: Choice[];
  timer?: { seconds: number; timeoutChoiceId: string };
  minigame?: MiniGameStep;
  next?: string;                // seçim yoksa otomatik geçiş
  branches?: { conditions: Condition[]; next: string }[]; // görünmez dallanma (ilk eşleşen)
  goto?: 'hub' | 'chapterEnd';
  cliffhanger?: boolean;
}

export interface Chapter {
  id: string;                   // "s1c01"
  title: string;
  startDay: number;
  startNode: string;
  nodes: Record<string, StoryNode>;
}
```

**Örnek düğüm (JSON):**
```json
{
  "id": "c01_kenan_demand",
  "speaker": "kenan",
  "text": "Abin bize yedi yüz elli bin borçlu, evlat. Abin ortada yok. Ama sen buradasın.",
  "mood": "danger",
  "timer": { "seconds": 8, "timeoutChoiceId": "silent" },
  "choices": [
    { "id": "beg", "text": "Lütfen... Biraz zaman verin.", "effects": [{ "type": "relation", "key": "kenan_trust", "add": -5 }], "next": "c01_kenan_beg" },
    { "id": "defy", "text": "Abim borçluysa abimi bulun.", "effects": [{ "type": "stat", "key": "rep_street", "add": 5 }, { "type": "stat", "key": "heat", "add": 10 }, { "type": "relation", "key": "kenan_trust", "add": 5 }], "next": "c01_kenan_slap" },
    { "id": "deal", "text": "Faizi dondurun, parayı bulurum.", "effects": [{ "type": "relation", "key": "kenan_trust", "add": 10 }, { "type": "flag", "key": "deal_with_kenan", "value": true }, { "type": "remember", "text": "Kenan bu anlaşmayı unutmayacak." }], "next": "c01_kenan_deal" },
    { "id": "silent", "text": "...", "next": "c01_kenan_silent" }
  ]
}
```

### 8.4 Hikaye Motoru Kuralları
- Motor **UI'dan tamamen bağımsız** saf TypeScript olmalı ve birim testleriyle kapsanmalı.
- `getCurrentNode(state)`, `getVisibleChoices(node, state)`, `choose(choiceId)`, `resolveMiniGame(result)`, `applyEffects(effects, state)`, `evaluate(condition, state)` fonksiyonları olmalı.
- Düğüme girerken: `onEnter` etkileri uygulanır → `branches` varsa ilk eşleşen dala gidilir → yoksa düğüm gösterilir.
- `textVariants` içinde ilk koşulu sağlanan metin kullanılır.
- `heat >= 100` olduğunda motor özel bir `heat_overflow` sahnesine yönlendirir (bölüme göre değişen bir baskın/yakalanma sahnesi; oyunu bitirmez, ağır bir bedel ödetir).

### 8.5 Hikaye Doğrulayıcı (`npm run validate`)
Tüm `content/**/*.json` dosyalarını tarar ve şunları raporlar:
- Var olmayan düğüme giden `next` / `outcomes` / `branches`
- Hiçbir yerden ulaşılamayan (yetim) düğümler
- Çıkışı olmayan düğümler (ne seçim, ne `next`, ne `goto`)
- Geçersiz stat / relation anahtarları
- `timer.timeoutChoiceId` değeri seçenekler arasında yok
- Yazılan ama hiç okunmayan flag'ler, okunan ama hiç yazılmayan flag'ler (uyarı)

### 8.6 Geliştirici Menüsü
Test linki başka telefonlara da gönderileceği için menü yalnızca şu durumlarda açılır: yerel geliştirme (`import.meta.env.DEV`) **veya** adrese `?debug=1` eklendiğinde (örn. `https://kara-defter.netlify.app/?debug=1`). Bir kez açıldığında localStorage'da hatırlanır. Normal test edenler menüyü görmez.

Mobilde hızlı test için kritik:
- Herhangi bir bölüm / düğüme atla
- Stat, ilişki ve flag'leri düzenle
- Mini oyunu doğrudan aç ve sonucu zorla (`fail` / `partial` / `success`)
- Günü ileri/geri al
- Kaydı sıfırla
- Köşedeki küçük bir butonla açılır

### 8.7 Test ve Dağıtım Akışı
1. **Yerel:** `npm run dev -- --host` ile aynı Wi-Fi'daki telefonlardan bilgisayarın IP adresiyle (örn. `http://192.168.1.20:5173`) anında test.
2. **Netlify:** Proje GitHub'a yüklenir, Netlify'da "Import from Git" ile bağlanır. Her `main` push'u ana linki günceller; her dal ve pull request için otomatik önizleme linki oluşur. Bu linkler istenen herkese gönderilir.
   - Alternatif (GitHub'sız): `npm run build` sonrası `dist/` klasörünü Netlify Drop'a sürükle-bırak.
3. **`netlify.toml`:** `command = "npm run build"`, `publish = "dist"`.
4. **Sürüm etiketi:** Ana menünün köşesinde küçük bir sürüm + build tarihi yazar (test edenler hangi sürümü oynadığını söyleyebilsin).
5. **Geri bildirim (MVP sonrası, isteğe bağlı):** Oyun içinde "Geri bildirim gönder" butonu, Netlify Forms ile metin + o anki düğüm id'si + stat'lar gönderilir.

---

## 9. MVP Kapsamı

**Dahil:**
- Sezon 1, Bölüm 1–9 tam hikaye (Türkçe metin)
- Hub sistemi (4 aksiyon + tuhaf olay tetikleri)
- 6 mini oyun (Kilit, Yük, Kaçış, Gizlenme, Pazarlık, Frekans)
- Defter ekranı, İlişkiler ekranı
- Zamanlı seçimler, "Bu seçim hatırlanacak" bildirimleri
- Otomatik kayıt + 3 kayıt yuvası
- Geliştirici menüsü (`?debug=1`) ve hikaye doğrulayıcı
- PWA (ana ekrana ekle, çevrimdışı) ve Netlify yayını
- 2 tuhaf olay (Kayıtsız Hasta, İkizin)

**Dahil değil (sonraki aşamalar):**
- Ses ve müzik (sadece altyapı)
- Gerçek illüstrasyonlar (MVP'de gradyan, silüet ve ikonlar)
- Sezon 2+
- Monetizasyon, analitik, bulut kaydı
- Çoklu dil

---

## 10. Geliştirme Aşamaları

1. **Temel:** Vite + React + TypeScript projesi, mobil web ayarları (8.1), tema, ekran yönlendirme, zustand store + persist, `netlify.toml`, PWA.
2. **Hikaye motoru:** Tipler, koşul/etki sistemi, motor, birim testleri, doğrulayıcı.
3. **Hikaye ekranı:** Metin kutusu, seçim butonları, zamanlı seçim, durum çubuğu, "hatırlanacak" bildirimi.
4. **Bölüm 1 içeriği:** Uçtan uca oynanabilir ilk bölüm. → *Telefonda test.*
5. **Mini oyun altyapısı + Kilit Açma.** Bölüm 2 içeriği. → *Telefonda test.*
6. **Hub sistemi** + Yük Yerleştirme. Bölüm 3.
7. Kalan mini oyunlar ve Bölüm 4–9.
8. Defter, İlişkiler, tuhaf olaylar, bölüm sonu ekranı.
9. Geliştirici menüsü (aslında 3. aşamadan itibaren kademeli eklenmeli), cilalama, haptics, geçişler.

Her aşama sonunda: `npm run validate`, `npm test`, `npm run build`, GitHub'a push ve Netlify linkinden telefonlarda oynanış testi.

---

## 11. Yazım Rehberi (hikaye metinleri için)
- Kısa paragraflar. Ekranda tek seferde en fazla 3–4 satır.
- Diyaloglar doğal, sokak dili ölçülü; küfür yok, gerilim tonla verilir.
- Anlatıcı ikinci tekil şahıs: "Kapıyı açıyorsun."
- Her bölümün son düğümü `cliffhanger: true` ve tek, vurucu bir cümleyle biter.
- Seçenek metinleri en fazla ~50 karakter, karakterin ne yapacağını net söyler.
- Bilgiyi tek seferde verme; her sahnede bir parça.

---

## 12. Uygulama Notları (geliştirme sırasında verilen kararlar)

> Tasarımda yazmayan ya da netleştirilmesi gereken noktalar için verilen kararlar. Büyük kararlar (hikaye, yeni sistem, mimari) eklenmeden önce onaylanır.

**Proje yapısı**
- Proje, 8.2'deki `kara-defter/` yerine doğrudan bu klasörün (repo kökü) içine kuruldu. Paket adı `kara-defter`.
- Birim testleri kökteki `__tests__/` klasöründe (8.2'deki gibi).
- Ek geliştirme paketleri: `tsx` (`scripts/validate-story.ts`'yi çalıştırmak için), `@types/*`.
- `npm run build` önce `npm run validate` çalıştırır; hatalı içerik yayına çıkamaz.
- Ana menüdeki "Bölümler" ve "Ayarlar" için `ChaptersScreen.tsx` ve `SettingsScreen.tsx` eklendi (8.2 listesinde yoktu).

**Fontlar**
- Oswald (başlık), Inter (metin), Caveat (defter el yazısı) `@fontsource` paketleriyle gömülü; çevrimdışı çalışır. Yalnızca `latin` + `latin-ext` alt kümeleri yüklenir. Kullanılan tüm kalınlıklarda ğ ü ş ı İ ö ç â î ve ₺ glyph'lerinin varlığı font dosyalarından doğrulandı.

**Mobil**
- `html/body`: `touch-action: manipulation` + `overscroll-behavior: none`. Kaydırılmayan oyun alanları `.no-touch` (`touch-action: none`), kaydırılabilir listeler `.scroll` (`pan-y`).
- iOS Safari `user-scalable=no` ayarını yok saydığı için `src/platform/mobileGuards.ts` gesture olaylarını, kaydırılabilir alan dışındaki `touchmove`'u, `dblclick`'i ve uzun basma menüsünü engeller.
- PWA `autoUpdate` modunda: yeni sürüm yayınlandığında sayfa kendini yeniler (otomatik kayıt sayesinde ilerleme kaybolmaz).
- Sürüm etiketi: `v<package.json sürümü> · <build tarihi> · <Netlify commit kısaltması>`.

**Oynanış**
- **Bölüm 4:** "Takipçiyi yakala" seçeneği, 3 saniyelik zamanlı seçimlerden oluşan bir zincirle (refleks sahnesi) oynanır; yeni bir mini oyun tipi eklenmez. "Ters takip et" seçeneği, `params: { mode: "follow" }` ile Gizlenme mini oyunudur (hedefi gözden kaçırmadan, devriyelere görünmeden izle).
- **Hub aksiyonları:** 9. bölümde "4 aksiyon" yazsa da 5.2'deki altı aksiyonun hepsi (Çalış, Bilgi topla, Defteri incele, Ödeme, Dinlen, Radyo) uygulanır.
- **Para dengesi:** 750.000 TL'yi Gün 30'a kadar tamamen ödemek mümkün olmalı, ama bunun için gece vardiyası, kumar masası ve Hub'da düzenli çalışma gibi riskli ya da yorucu yollar gerekir. Kesin tutarlar içerik yazılırken belirlenecek ve buraya eklenecek.

**Hikaye motoru (2. aşama)**
- Motor fonksiyonları saf ve değişmezdir; hikayeyi ve durumu parametre alır, yeni durum döndürür: `choose(story, state, choiceId, { timedOut })`, `advance(story, state)` (seçimsiz düğümde `next`/`goto`), `resolveMiniGame(story, state, result, score)`, `getCurrentNode`, `getVisibleChoices`, `getNodeText`, `applyEffects(effects, state)`, `evaluate(condition, state)`. Oyun durumu tipi `GameState` (`src/engine/types.ts`) 8.3'teki tiplerin altına eklendi; 8.3'teki tipler birebir korunur.
- Başlangıç: 1.500 TL para, 750.000 TL borç, heat 0, itibar 0, tüm ilişkiler 0, enerji 3.
- `stat` etkisinde önce `set`, sonra `add` uygulanır; değerler 5.1 aralıklarına sıkıştırılır (gün en fazla 30). `advanceDay` enerjiyi 3'e yeniler.
- `flag` koşulunda `equals` de `exists` de yoksa değerin "doğru" olması aranır (true, 0 olmayan sayı, boş olmayan metin).
- Dalları (`branches`) olan bir düğümde hiçbir dal eşleşmezse düğüm gösterilir; `next`'e oyuncu dokununca geçilir.
- Süre dolunca (`timedOut`) `timeoutChoiceId` seçeneği, koşulları sağlanmasa bile seçilir.
- **heat_overflow:** Her bölüm id'si `_heat_overflow` ile biten en fazla bir düğüm tanımlayabilir. Bir geçiş anında heat ≥ 100 ise motor oraya sapar ve asıl hedefi saklar. Bu sahne `onEnter` içinde heat'i düşürmek zorundadır. Sahnenin sonunda `"next": "@resume"` kullanılır ve hikaye kesildiği yerden devam eder. Bölümde böyle bir düğüm yoksa bir şey olmaz.
- **"Hatırlıyor musun?":** Bir etki listesinde `remember` varsa, aynı listede yazılan flag'ler seçim metni ve günüyle `memories` alanına kaydedilir. İleride bu flag'i okuyan bir dal ya da metin varyantı eşleştiğinde motor otomatik olarak "Hatırlıyor musun? Gün 4'te: “…”" bildirimi üretir; içerik yazarının ek bir şey yapması gerekmez.
- Bir düğümde hem seçim hem mini oyun olamaz.
- İçerik dosyaları: bölüm dosyaları `startNode` + `nodes` içerir; `notebook.json` biçimi `{ "entries": [{ "id", "title", "date?", "text" }] }`.

**Doğrulayıcı**
- 8.5'teki kontrollere ek olarak şunları da denetler: yinelenen bölüm, düğüm ve seçenek id'leri; düğüm anahtarı ile id uyuşmazlığı; mini oyun tipi, zorluk değeri ve `skipIf`/`skipTo` tutarlılığı; defterde olmayan `notebook` girişleri; heat_overflow kuralları; `@resume`'un yalnızca heat_overflow zincirinde kullanılması.
- Yetim düğümler hata sayılır. Flag tutarsızlıkları, eksik cliffhanger ve Yazım Rehberi uzunlukları (seçenek 50, düğüm metni 240 karakteri geçerse) yalnızca uyarı verir.
- Hub gibi kodun kendisinin okuduğu/yazdığı flag'ler, doğrulayıcının `codeReadFlags`/`codeWrittenFlags` seçenekleriyle uyarıdan muaf tutulur.

**Hikaye ekranı ve geliştirici menüsü (3. aşama)**
- Konuşmacı adları `content/season1/characters.json` dosyasından gelir (`{ "characters": [{ "id", "name" }] }`). Düğümdeki `speaker` bu listede olmalıdır; doğrulayıcı bilinmeyen konuşmacıyı hata sayar.
- Arka plan anahtarları `src/theme/backgrounds.ts` dosyasında tanımlıdır (gradyan, ışık, silüet, yağmur). Doğrulayıcı bilinmeyen anahtarı hata sayar. Yeni bir mekân için önce oraya anahtar eklenir.
- `mood` görsel tonu belirler: `tense` turuncu alt ışık, `danger` kırmızı nabız gibi atan kenar, `mystery` mavi sis.
- Ekrana dokunmak önce yazılmakta olan metni tamamlar, sonra seçimsiz düğümlerde hikayeyi ilerletir. Seçenekler belirdikten sonraki ilk 350 ms dokunmalar yok sayılır; böylece metni geçmek için yapılan hızlı ikinci dokunuş yanlışlıkla bir seçim yapmaz.
- Zamanlı seçimde geri sayım metin bittikten sonra başlar. Geri sayım boyunca ekran hafifçe titrer ve saniyede bir kalp atışı titreşimi olur (yalnızca Android).
- "Hatırlıyor musun?" bildirimi, ilgili seçimden sonra en az bir seçim daha yapılınca ya da gün değişince gösterilir; seçimin hemen ardından gösterilmez. Aynı geçişte tekrarlanmaz.
- Otomatik kayıt her motor adımında yapılır. Ana menüde "Devam Et" butonu kayıt etiketini gösterir ("Gün 4 · Liman"). Kayıt varken "Yeni Oyun" önce onay ister.
- Geliştirici menüsü: DEV butonu üst çubuğun ortasındadır. Sekmeler: Düğüm (arama, düğüme ya da bölüm başına atlama), Durum (stat, ilişki, gün), Flag (ekle, düzenle, sil), Kayıt (sıfırla, durumu JSON olarak gör). `?debug=0` menüyü kapatır.
- `__tests__/content.test.ts`, gerçek içeriği her testte rastgele kararlarla 150 kez baştan sona oynar ve hiçbir yolun motoru çökertmediğini denetler.

**Sezon 1 akışı (4–7. aşamalar)**
- Gün planı: Bölüm 1 (Gün 1) → 2 (Gün 2–3) → 3 (Gün 4) → Hub 5–8 → 4 (Gün 9) → Hub 10–12 → 5 (Gün 13–14) → Hub 15–17 → 6 (Gün 18) → Hub 19 → 7 (Gün 20) → Hub 21 → 8 (Gün 22–25) → 9 (Gün 26–30). Bölüm başlangıç günleri 3.5'teki gibidir.
- Bölümler gece biter: bölüm sonundan sonra gün bir ilerler. Sıradaki bölümün günü geldiyse doğrudan o başlar, gelmediyse Hub açılır. Hub'da "Günü bitir" bölüm gününe ulaşınca bölümü başlatır.
- Hub aksiyonları: Limanda çalış (1 enerji, Yük Yerleştirme; zorluk günle artar), Gece vardiyası (yalnızca `night_shift` flag'iyle; günde bir, 3 kat ücret, heat +6), Bilgi topla (1 enerji, `hub_events.json`'dan ağırlıklı rastgele; bir kez görülecek olaylar önceliklidir), Defteri incele (1 enerji; `hubUnlock` koşulu sağlanan ilk giriş), Kenan'a öde (0 enerji), Dinlen (tüm enerji, heat −10), Radyoyu dinle (0 enerji; enerji bitince, yani gece, günde bir kez).
- Ücret: başarı 9.000, kısmi 5.000, başarısız 1.500 TL + puan × 30. `rizza_trust` ≥ 30 ise %15 fazla; gece vardiyası ×3. Hub'da heat 100'e ulaşırsa baskın olur: paranın %25'i gider, heat 50'ye iner.
- Para dengesi: Hub'da 11 serbest gün var. Borcun tamamını ödemek; gece vardiyasını kabul etmeyi, mini oyunlarda iyi olmayı, Kenan'a bilgi vermeyi (borç −100.000) ve son günleri çalışarak geçirmeyi gerektirir. Ortalama bir oyuncu borcun yarısı civarında ödeyip "Kenan süre verir" ya da "kaçış" sonuna düşer.
- Gün 30 ödemesi: Etki şeması sabit tutar aldığı için "elindeki her kuruşu ver" seçeneği, görünmez dallardan oluşan bir döngüyle uygulanır (`c09_pay_loop`: 100.000 / 10.000 / 1.000 / 100'lük dilimler). Böylece 8.3'teki tipler değişmeden kalır. 100 TL'den az kalan borç ödenmiş sayılır.
- Bölüm 5'te masada kaybetmek Kenan'ın parası gittiği için borca 10.000 TL ekler.
- Bölüm 8'deki Kenan araması "Patron süreyi kısalttı. Uzatma yok, faiz dondurma yok... Beş günün kaldı" diye yazıldı. Son gün yine Gün 30'dur; kısalan şey ek süre umududur.
- Bölüm 8, Gün 23–24 tek bir seçimle geçer (çift vardiya / Leyla'yla iz sürmek / Nil). Bölüm 9, Gün 26–29 da tek bir hazırlık seçimiyle geçer (para / Kenan'dan iş / Rıza'yla konteyner).
- Konteyner ipuçları: `clue_container_a` (Bölüm 2 kilit, başarı ya da kısmi; Bölüm 2'de kaçarsa Bölüm 6'da gelir), `clue_container_b` (Bölüm 6 kilit, başarı ya da kısmi), `container_number` (Bölüm 8 frekans, başarı ya da kısmi).
- Sezon 1 flag'leri: `deal_with_kenan`, `notebook_home|nil|split`, `clue_container_a|b`, `container_number`, `night_shift`, `found_jacket`, `rizza_suspicious`, `leyla_ally|neutral|used`, `told_kenan`, `kept_secret`, `met_aksoy`, `pages_stolen`, `elevator_answer` (brother|city|silence), `took_ferry`, `gave_notebook`, `owes_kenan`, `fled_kenan`. Her biri Sezon 1'de en az bir yerde geri döner (dal ya da metin varyantı).

**Mini oyunlar**
- Ortak akış `MiniGameHost`: kural cümlesi → Başla → 3-2-1 → canvas → sonuç kartı (Başardın / Yarım yamalak / Olmadı + puan). Debug açıkken altta sonucu zorlayan butonlar vardır. Her oyun, React'tan bağımsız bir sınıftır (`src/minigames/<oyun>/`) ve birim testleri vardır.
- Kilit Açma: 3–5 pim (zorlukla). Hatasız ya da tek hatayla başarı, 2–3 hata kısmi, 4 hata ya da süre bitimi başarısız. `params.dark`: fener ışığı göstergenin ucunu takip eder, süre daha kısadır.
- Yük Yerleştirme: 6×7 ambar, 3 parçalık tepsi, sürükle-bırak (parça parmağın 70 px üstünde durur), çöp −3 sn. %85 doluluk başarı, %60 kısmi.
- Kaçış: 3 şerit; kaydırma ya da ekranın yarısına dokunma. Çarpışmasız başarı, 1–2 çarpışma kısmi, 3 çarpışma başarısız.
- Gizlenme: 7×11 ızgara, sıra tabanlı. Devriyelerin görüş konisi duvarda kesilir; görülünce başa dönülür. Görülmeden başarı, bir kez görülürsen kısmi, iki kez görülürsen başarısız. `params.mode = "follow"`: hedef bir yol boyunca ilerler, arkasına dönmeden önce bir tur "!" ile uyarır. 5 kareden fazla uzaklaşırsan iki tur sonra kaybedersin.
- Pazarlık: ilgi dalgalanır, sabır azalır, 3 tur. En az 2 iyi tur ve hiç kötü tur yoksa başarı, 2 kötü tur başarısız.
- Frekans Yakalama: kadran parmakla çevrilir (bir tur = 5 MHz). Hedef ±tolerans içinde 2,5 sn tutulmalıdır. Sürenin ilk yarısında başarı, sonra kısmi, süre biterse başarısız.

**8. aşama: Defter, İlişkiler, tuhaf olaylar, bölüm sonu, kayıtlar**
- Oyun içi menü: durum çubuğundaki menü butonu alt panel açar (Devam, Defter, İlişkiler, Kaydet, Ana menü).
- Defter: tüm girişler `notebook.json` sırasıyla gösterilir. Açılmamış girişler bulanıktır. Sayfalar kaydırarak ya da ‹ › ile çevrilir. Ekran, en son açılan sayfadan başlar.
- İlişkiler: karakter bilgileri `characters.json` dosyasındadır (`role`, `bio`, `relation`, `metIn`). Bir karakter, tanışma bölümü geçildiyse ya da o bölümdeyken ilişki puanı değiştiyse tanınmış sayılır. Etiketler: ≤ −40 Düşman, < −5 Güvenmiyor, ≤ 10 Temkinli, < 40 Güveniyor, sonrası Sadık. Kesin sayı gösterilmez; yalnızca kabaca bir konum çubuğu vardır.
- Tuhaf olaylar: `side_scenes.json` içinde bölüm biçiminde kısa sahnelerdir (`{ "scenes": [...] }`). Hub olayı `scene` alanıyla bir sahneyi başlatır, sahne `goto: "hub"` ile Hub'a döner. Sahne düğümleri bölüm kimliğini (`chapterId`) değiştirmez. Kayıtsız Hasta: Gün 10+, bilgi toplarken (Nil'in hastaneye ilaç ricası). İkizin: Gün 15+. Takip olayları: `radio_patient`, `info_twin_again`. Flag'ler: `met_patient` (talked|asked|fled), `twin_seen` (followed|asked|ignored).
- Bölüm sonu ekranı: bu bölümde verilen kararlar listelenir; "hatırlanacak" olanlar ◆ ile işaretlidir. Gün, para ve borç da gösterilir. "Diğer oyuncuların %X'i" kısmı MVP'de kapalıdır (sahte yüzde test edenleri yanıltır).
- Kayıt: otomatik kayda ek olarak 3 yuva vardır (oyun içi menü → Kaydet; ana menü → Bölümler → yükle/sil). Her bölüme girildiğinde başlangıç durumu kontrol noktası olarak saklanır. Ana menü → Bölümler'den ulaşılan bir bölüm başından yeniden oynanabilir; bu, otomatik kaydın üstüne yazar.

---

## 13. Görsel Kimlik

> Sanat yönü: **noir çizgi roman**. Düz renkli, keskin gölgeli vektör illüstrasyon; kontur yok ya da çok az. Yüzlerin bir kısmı hep gölgede. Dış görsel dosyası yoktur; her şey kod içinde SVG ve CSS'tir (`src/art/`).

### 13.1 Palet ve ışık
- Temel palet 7.2'dir. Gölgeler saf siyah değil, mor-lacivert bir koyuluktur (`#120e18`).
- Işık kaynakları: **sodyum turuncusu** sokak lambası (`#F2994A`), **soğuk mavi** ay ışığı (`#8fb3e8`), **neon** (pembe `#ff4f8b`, camgöbeği `#4fe3ff`, eczane yeşili).
- Karakter imza renkleri: Ege soluk mavi `#8fb3d9`, Kenan hardal `#d4a02a`, Leyla kırmızı `#d6453d`, Rıza pas turuncusu `#b5532a`, Nil yeşil `#4fae7f`, Aksoy altın (yalnızca yüzük) `#f2c14a`.

### 13.2 Karakter portreleri
- Katmanlı SVG bileşeni: siluet/gövde → kıyafet → saç → imza obje → yüz ve ifade → sert gölge. Her portre en az 3 ifade gösterir: `neutral` (nötr), `tense` (gergin), `angry` (öfkeli), `afraid` (korkmuş).
- **Ege:** ıslak, dağınık saç; yorgun gözler; imza soluk mavi. Kıyafeti yükselişi gösterir: Bölüm 1–4 kapüşonlu, Bölüm 5–8 deri ceket, Bölüm 9 uzun koyu palto. Ege konuşan karakter değildir; portresi oyun içi menüde, bölüm sonu ekranında ve galeride görünür.
- **Kerem:** asla tam gösterilmez; yalnızca sırtı dönük ya da yüzü yırtık bir fotoğraf olarak görünür.
- **Kenan "Tilki":** zayıf, uzun deve tüyü palto, sivri hatlar, ağzında kürdan; hardal atkı.
- **Leyla:** kısa saç, yağmurluk, boynunda kırmızı ışıklı ses kayıt cihazı.
- **Rıza Usta:** iri, bıyıklı, kasket, pas turuncusu liman yeleği.
- **Nil:** eczacı önlüğü, sıcak yüz; oyunun tek sıcak ışıkla aydınlanan karakteri; yeşil atkı ve rozet.
- **Mehmet Aksoy:** takım elbise, yüzü her zaman gölgede; yalnızca yüzüğü ışık alır.
- **Asansördeki Yabancı:** yüzü yok; yalnızca asansör aynasındaki bulanık yansıması.
- **Radyodaki Ses:** portre yok; ses dalgası animasyonu.
- Hikaye ekranında konuşan karakterin portresi metin kutusunun üstünde, sol altta belirir. Düğümdeki `expression` alanı ifadeyi seçer (yoksa `neutral`).

### 13.3 Mekanlar
- Her mekan üç katmanlı SVG'dir (uzak / orta / yakın). Katmanlar yavaşça kayarak hafif paralaks verir (yalnızca `transform`, GPU dostu).
- Mekan listesi (`background` anahtarları): `home_night`, `home_morning` (Ege'nin evi), `kerem_room`, `doorway`, `shop_closed` (Hasan Usta'nın dükkânı), `port_day`, `port_night`, `containers` (liman: vinçler, konteynerler), `street_night`, `neighborhood_day` (sokaklar), `gambling_den` (kumar masası), `elevator`, `plaza` (plaza asansörü), `ferry_fog` (sisli vapur iskelesi), `hospital` (hastane koridoru), `rooftop`, `radio_night`, `blackout`, `black`.

### 13.4 Atmosfer (mood)
- `calm`: hafif yağmur. `tense`: yoğun yağmur ve vinyet. `danger`: kırmızımsı ışık ve hafif titreme. `mystery`: sis ve ışık titremesi.
- İç mekanlarda yağmur camdaki damlalar gibi daha silik görünür.
- `blackout` arka planına girildiğinde ekran gerçekten kararır: kısa bir elektrik sönme titremesi, ardından neredeyse siyah ekran; durum çubuğu ve metin kutusu da kararır, yalnızca telefon feneri konisi görünür.

### 13.5 Sinematik sunumlar
- `StoryNode` isteğe bağlı `presentation` alanı alır: `panel` (çizgi roman paneli; yakın plan portre ya da büyük ses efekti), `phone` (telefon mesaj ekranı), `radio` (dalga formu ve parazit), `notebook` (el yazısı defter sayfası), `headline` (haber manşeti).
- Sunumdaki metin, isteğe bağlı `caption` alanından gelir; görsel metin de koda gömülmez. `phone`, `notebook` ve `headline` için `caption` zorunludur.
- Kullanım: Bölüm 1 defterin son sayfası (`notebook`) ve radyo (`radio`); Bölüm 2 duvar yazısı (`panel`); Bölüm 3 fotoğraf (`phone`); Bölüm 5 ve 8 radyo mesajları (`radio`); Bölüm 6 haber (`headline`); Bölüm 9 fotoğrafın arkası ve Kerem'in notu (`notebook`).

### 13.6 Bölüm kapakları ve arayüz
- Her bölüm başında bir kapak kartı gösterilir: bölüm numarası, adı ve tek bir sembolik illüstrasyon. `Chapter` isteğe bağlı `cover` alanı alır: `door`, `notebook`, `crane`, `shadow`, `cards`, `bulb`, `elevator`, `radio`, `photo`.
- "Bu seçim hatırlanacak" bildirimi çizgi roman anlatı kutusu biçimindedir: krem zemin, siyah büyük harf, sert gölge.
- Bölüm sonu ekranı bir çizgi roman sayfası gibidir: Ege'nin o anki kıyafetiyle portresi ve kararlar anlatı kutularında.
- Ana menü: yağmurlu şehir silueti ve bir çatıda bekleyen siluet (Bölüm 1'in cliffhanger'ına gönderme).

### 13.7 Performans ve erişilebilirlik
- Hedef 60 fps, eski Android'ler dahil. Animasyonlar yalnızca `transform` ve `opacity` kullanır; SVG filtreleri ve CSS blur kullanılmaz (sis ve gölgeler gradyanla yapılır).
- Ayarlar'da **Azaltılmış efekt** seçeneği vardır: yağmur, sis, paralaks, titreme ve ışık titremesi kapanır; geçişler sadeleşir. İşletim sisteminde "hareketi azalt" açıksa varsayılan olarak açık gelir.
- Doğrulayıcı `expression`, `presentation`, `caption` ve `cover` alanlarını da denetler.
- Geliştirici menüsünde **Galeri** vardır: her karakterin ifadeleri (Ege için kıyafetleri), her mekan (ruh hali seçilebilir), her sunum türü ve her bölüm kapağı tek tek görüntülenebilir.
