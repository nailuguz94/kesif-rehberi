# Keşif Rehberi

Türkiye'deki tarihi yapıları ve doğal güzellikleri fotoğraftan tanıyan, bilgilerini anlatan web uygulaması. Tarayıcıda çalışır; hesap ve geçmiş yalnızca kullanılan cihazda saklanır.

## Veriler

- `data/places.json`: Vikipedi'de sayfası olan yerler (ad, kısa açıklama, konum, il).
- `data/sites.json`: az bilinen yerler (ad, tür, konum, il, ilçe, biliniyorsa kullanım yılları).
- `data/tanima.bin`, `data/tanima.json`: ünlü yerleri fotoğraftan tanıyan sınıflandırıcı. `Xenova/clip-vit-base-patch16` ve `Xenova/dinov2-small` (q8) görüntü vektörleri üzerinde eğitildi. Model değişirse yeniden eğitilmelidir.
- `data/prompts.bin`, `data/prompts.json`: sahne türünü ayırt eden metin vektörleri.

## Kaynaklar ve lisanslar

- `data/sites.json`: [Türkiye Cultural Heritage Sites v1.0](https://huggingface.co/datasets/sanugteknoloji/turkiye-cultural-heritage-sites) by Sanug Teknoloji A.Ş., licensed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Contains information from © OpenStreetMap contributors (ODbL), Wikidata (CC0) and Pleiades (CC BY 3.0). Bu dosya kaynaktan süzülerek ve kısaltılarak üretildi, aynı lisansla paylaşılır.
- `data/places.json`: kısa açıklamalar Türkçe Vikipedi'den alındı ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.tr)).
- `data/tanima.*`: [Türkiye Tarihi Yerler TTY-100](https://huggingface.co/datasets/KeremTT/turkiye-tarihi-yerler-tty100) (CC BY-SA 4.0) ve [Google Landmarks Dataset v2](https://github.com/cvdfoundation/google-landmark) fotoğraflarından hesaplandı; fotoğrafların kendisi bu depoda yoktur.

Konum bilgileri yalnızca gezi ve öğrenme içindir. İzinsiz kazı yapmak suçtur.
