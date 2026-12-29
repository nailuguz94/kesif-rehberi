# Keşif Rehberi

Tarihi yapıları ve doğal güzellikleri fotoğraftan tanıyan, bilgilerini anlatan web uygulaması. Tarayıcıda çalışır; hesap ve geçmiş yalnızca kullanılan cihazda saklanır.

- `data/places.json`: tarihi yerler veri tabanı (ad, kısa açıklama, konum, bölge). Kısa açıklamalar Türkçe Vikipedi'den alınmıştır (CC BY-SA 4.0).
- `data/places.bin`, `data/prompts.bin`: fotoğraftan tanıma için `Xenova/clip-vit-base-patch16` modeliyle üretilmiş görsel eşleme verileri. Model değişirse yeniden üretilmelidir.
