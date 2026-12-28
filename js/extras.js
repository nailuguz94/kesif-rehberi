// "Daha Detaylı Anlat" bölümünün ek bilgileri.
// Buradaki metinler, ekranda zaten görünen özet / tarihçe / ipucu yazılarını tekrar etmez;
// tekrar kontrolü ayrıca removeRepeated() ile cümle cümle yapılır.

export const EXTRAS_VERSION = 2;

const EXTRA_FACTS = {
  ayasofya: [
    ['Mimarları ve yapım süreci', 'Yapıyı mimarlıktan çok matematik ve fizik bilgisiyle tanınan iki kişi, Trallesli (Aydın) Anthemios ile Miletli İsidoros tasarladı. İnşaat altı yıldan kısa sürede bitti. Aynı yerde daha önce iki kilise vardı; ikisi de ayaklanmalarda yandı.'],
    ['Kubbenin çöküşü', 'İlk kubbe 558’de deprem sonrası çöktü. Yerine Miletli İsidoros’un yeğeni daha dik bir kubbe yaptı. 16. yüzyılda Mimar Sinan duvarları dışarıdan payandalarla güçlendirdi.'],
    ['Değişen kimliği', '1204’teki Haçlı işgalinden 1261’e kadar Katolik katedrali olarak kullanıldı. 1453’te camiye, 1930’larda müzeye, 2020’de yeniden camiye dönüştü.'],
    ['Gözden kaçan izler', 'Üst galerideki mermer korkulukta bir Viking’in kazıdığı runik yazı bulunur. Aynı katta İstanbul’un işgaline öncülük eden Venedik Doçu Enrico Dandolo’nun adını taşıyan bir mezar taşı vardır.']
  ],
  sultanahmet: [
    ['Altı minare söylentisi', 'Halk anlatısına göre mimar, padişahın "altın" sözünü "altı" anlamıştır. Bir başka anlatı, Mekke’dekiyle eşit sayıda minare tartışma yaratınca oraya yedincisinin eklendiğini söyler. İki hikâye de belgeye dayanmaz.'],
    ['Kapıdaki zincir', 'Hipodrom tarafındaki avlu girişinde ağır bir demir zincir asılıdır. Avluya at sırtında yalnızca padişah girebilirdi; zincire çarpmamak için başını eğmesi gerekirdi. Bu, Allah’ın huzurunda alçakgönüllülüğün işaretiydi.'],
    ['Ölçüleri', 'Ana kubbenin çapı 23,5 metre, iç yüksekliği 43 metredir. İçerisi yaklaşık 260 pencereden ışık alır.'],
    ['Çevresindeki külliye', 'Medrese, imaret, darüşşifa, hamam ve arasta birlikte planlandı. I. Ahmed’in türbesini oğlu II. Osman tamamlattı; IV. Murad ile Kösem Sultan da orada yatar.']
  ],
  galata: [
    ['İlk adı ve yüksekliği', 'Cenevizliler yapıya "Christea Turris", yani İsa Kulesi diyordu. Süs kısmı hariç 62,59 metre yüksekliğindedir; seyir katı 51,65 metrededir.'],
    ['Yangın gözcülüğü', '1717’den sonra şehirdeki yangınları görmek için kullanıldı. İronik biçimde kule de 1794 ve 1831’de yangın geçirdi.'],
    ['Kaybolan külah', 'Bugünkü sivri çatı özgün değildir. 19. yüzyılda külahını kaybeden yapı uzun süre çatısız kaldı; şimdiki külah 1965–1967 onarımında yapıldı.'],
    ['Hezarfen’in uçuşu', 'Evliya Çelebi, Hezarfen Ahmed Çelebi’nin buradan kanatlarla Üsküdar’a uçtuğunu yazar. Olayı anlatan başka bir dönem kaynağı olmadığı için tarihçiler bu anlatıya temkinli yaklaşır.']
  ],
  kiz_kulesi: [
    ['Yılan efsanesi', 'Bir kâhin, imparatorun kızının on sekiz yaşında yılan sokmasıyla öleceğini söyler. Babası onu adaya kapatır, ama meyve sepetine gizlenen yılan kehaneti gerçekleştirir. Türkçe ad bu hikâyeyle açıklanır.'],
    ['Leandros karışıklığı', 'Avrupalılar yapıya "Leandros Kulesi" de der. Oysa sevgilisine yüzerken boğulan Leandros’un hikâyesi burada değil, Çanakkale Boğazı’nda geçer.'],
    ['Boğaz’a çekilen zincir', '1110’da İmparator I. Aleksios Komnenos buraya ahşap bir kule yaptırdı. Karşı kıyıya uzanan demir zincirle gemi geçişi denetleniyordu.'],
    ['Yakın geçmişi', '1721’de yandıktan sonra yeniden yapıldı. 1999’da James Bond filmi "Dünya Yetmez"de görüldü. Son büyük onarım 2021’de başladı, yapı Mayıs 2023’te yeniden ziyarete açıldı.']
  ],
  topkapi: [
    ['Avlu düzeni', 'Yapılar iç içe dört avlu çevresine dizilir. İlk avluya halk da girebilirdi; içeri doğru ilerledikçe giriş izni daralır, üçüncü avluda padişahın özel dünyası başlardı.'],
    ['Kubbealtı’ndaki pencere', 'Divan toplantıları ikinci avludaki Kubbealtı’nda yapılırdı. Padişah, görüşmeleri salona bakan kafesli bir pencerenin ardından dinleyebilirdi.'],
    ['Hazinenin ünlüleri', '86 karatlık Kaşıkçı Elması ve zümrütlü Topkapı Hançeri hazinenin en bilinen parçalarıdır. Hançer, İran hükümdarı Nadir Şah’a armağan olarak yola çıkarılmış, şah öldürülünce geri dönmüştür.'],
    ['Müzeye dönüşmesi', 'Cumhuriyet’in ilanından kısa süre sonra, 1924’te müze yapıldı. Tarihi Yarımada’nın parçası olarak 1985’ten beri UNESCO Dünya Mirası Listesi’ndedir.']
  ],
  dolmabahce: [
    ['Adının kaynağı', 'Burası eskiden donanmanın demirlediği bir koydu. Koy zamanla doldurulup hasbahçeye çevrildi; "dolma bahçe" adı buradan gelir.'],
    ['Rakamlarla yapı', '285 oda, 46 salon, 6 hamam ve 68 tuvalet bulunur. Tavan süslemelerinde yaklaşık 14 ton altın kullanıldığı aktarılır. Projeyi Garabet Balyan ile oğlu Nigoğos Balyan yürüttü.'],
    ['Durdurulan saatler', 'Atatürk’ün vefatının ardından bütün saatler 9.05’e ayarlanmıştı. Bugün yalnızca onun odasındaki saat 9.05’i gösterir.'],
    ['Resim koleksiyonu ve son halife', '202 yağlı boya tablodan 23’ü deniz ressamı Ayvazovski’nindir. Hanedandan burada son oturan kişi, halifelik 1924’te kaldırılınca yurt dışına çıkan Abdülmecid Efendi’ydi.']
  ],
  yerebatan: [
    ['Ölçüleri', 'Yaklaşık 138 metre uzunluğunda ve 65 metre genişliğindedir. Her biri 9 metrelik sütunlar 12 sıra hâlinde, 28’erli dizilir.'],
    ['Suyun yolculuğu', 'Su, kentin 19 kilometre kuzeyindeki Belgrad Ormanı yönünden kemerlerle taşınıyordu.'],
    ['Yeniden keşfi', 'Osmanlı döneminde varlığı neredeyse unutuldu. 1540’larda Fransız gezgin Petrus Gyllius, halkın evlerinin altından kovayla su çektiğini, hatta balık tuttuğunu duyunca peşine düştü ve içeride kayıkla dolaştı.'],
    ['Ters duran başlar', 'Medusa bloklarından biri yan, diğeri baş aşağı durur. Büyük olasılıkla eski bir yapıdan devşirilip yalnızca kaide olarak kullanıldılar. Sütunlardan birindeki göz yaşı biçimli oyma da ilgi çeker.'],
    ['Romanlarda', 'Dan Brown’ın "Cehennem" romanının sonu burada geçer. 2017’de başlayan onarım ve depreme karşı güçlendirmenin ardından 2022’de yeniden açıldı.']
  ],
  suleymaniye: [
    ['Sayıların anlamı', 'Dört minarede toplam on şerefe vardır. Bu sayı, Kanuni’nin onuncu Osmanlı padişahı olmasına bağlanır. Kubbe 53 metre yüksekliğinde, yaklaşık 26,5 metre çapındadır; yani yükseklik çapın iki katıdır.'],
    ['Başlı başına bir mahalle', '1550–1557 arasında camiyle birlikte medreseler, tıp okulu, hastane, imaret, hamam, kervansaray ve dükkânlar da kuruldu.'],
    ['Burada yatanlar', 'Kanuni ile Hürrem Sultan’ın türbeleri kıble tarafındaki haziredir. Mimar Sinan’ın mütevazı mezarı ise külliyenin hemen dışında, kuzeydedir.'],
    ['Geçirdiği felaketler', '1660 yangınında zarar gördü, 1766 depreminde kubbesinin bir bölümü çöktü. I. Dünya Savaşı’nda avlusu silah deposu yapıldı ve burada çıkan yangın yeni hasar bıraktı.']
  ],
  rumeli_hisari: [
    ['Kulelere adını veren paşalar', 'Üç büyük kulenin yapımı üç vezire bırakıldı: Saruca, Çandarlı Halil ve Zağanos. En yükseği 28 metreyle Saruca Paşa Kulesi’dir; duvarları 7 metre kalınlığa ulaşır.'],
    ['İlk adı', 'Yapıya önce hem "boğazı kesen" hem "gırtlak kesen" anlamına gelen Boğazkesen dendi.'],
    ['Batırılan Venedik gemisi', 'Aynı yılın sonbaharında dur emrine uymayan bir Venedik gemisi tek top atışıyla batırıldı. Bu olay, toplarla kurulan ablukanın gerçekten işlediğini gösterdi.'],
    ['Sonraki yüzyıllar', '17. yüzyılda savaş esirleri burada tutuldu. 1746 yangınında ahşap bölümler yok oldu. Surların içinde zamanla bir mahalle oluştu; evler 1950’lerde kaldırıldı ve yapı 1960’ta müze oldu.']
  ],
  bogazici_koprusu: [
    ['Teknik ölçüler', 'Toplam uzunluğu 1.560 metre, iki kule arasındaki açıklık 1.074 metredir. Kuleler 165 metre yüksektir; tabliye denizden 64 metre yukarıdadır ve büyük gemiler altından geçer.'],
    ['Dünyadaki yeri', 'Tamamlandığında ana açıklık bakımından dünyada dördüncüydü ve ABD dışındakilerin en uzunuydu.'],
    ['Anlamlı tarih', '30 Ekim’deki açılış, Cumhuriyet’in 50. yıl dönümünün bir gün sonrasına denk geldi. Tasarım, İngiliz mühendisler Gilbert Roberts ve William Brown’ın ekibine aittir.'],
    ['Adı ve koşusu', '2016’daki darbe girişiminde burada hayatını kaybedenlerin anısına 15 Temmuz Şehitler Köprüsü adını aldı. İstanbul Maratonu’nda trafiğe kapanır ve koşucular bir kıtadan ötekine geçer.']
  ],
  anitkabir: [
    ['Yarışmayla seçilen proje', 'Uluslararası yarışmaya 49 proje gönderildi; birinci seçilen tasarım Emin Onat ile Orhan Arda’nındır. İnşaat 1944’te başladı ve dokuz yıl sürdü.'],
    ['On beş yıllık bekleyiş', 'Atatürk’ün naaşı 1938’den itibaren Ankara Etnografya Müzesi’nde bekledi ve 10 Kasım 1953’te buraya taşındı.'],
    ['Lahit ve toprak', 'Görünen kırmızı mermer lahit semboliktir; asıl mezar tam altındaki odadadır. Mezarın çevresindeki pirinç vazolarda 81 ilden, Kuzey Kıbrıs’tan ve Azerbaycan’dan getirilen topraklar durur.'],
    ['Semboller', 'Yol boyunca dizilen 24 heykel 24 Oğuz boyunu temsil eder; çiftler hâlinde durmaları birlik anlamı taşır. Yolun uzunluğu 262 metredir.'],
    ['Tepenin eski sahipleri', 'Anıttan önce Rasattepe denen bu yerde Frig dönemine ait mezar tepeleri kazıldı. İkinci Cumhurbaşkanı İsmet İnönü’nün mezarı da buradadır.']
  ],
  kapadokya: [
    ['Hangi volkanlar?', 'Kayaların kaynağı Erciyes, Hasandağı ve Güllüdağ çevresindeki eski patlamalardır. Üstteki sert katman şapka görevi görür, alttaki yumuşak kaya daha hızlı aşınır; koni biçimi böyle ortaya çıkar.'],
    ['Derinkuyu’nun bulunuşu', 'Yaklaşık 85 metre derine inen Derinkuyu, 1963’te evini onaran birinin duvar arkasında bir oda bulmasıyla ortaya çıktı. 20 bin kişiyi hayvanları ve erzakıyla barındırabildiği düşünülür.'],
    ['Karanlık Kilise’nin renkleri', 'Göreme’deki Karanlık Kilise’ye çok az ışık girer. Freskleri bu yüzden komşu kiliselerdekilerden çok daha canlı kalmıştır.'],
    ['Güvercinlikler ve çömlek', 'Kayalardaki küçük delikler güvercinliktir; gübre, bağlarda kullanılırdı. Avanos’ta ise Kızılırmak’ın kırmızı kiliyle çömlek yapma geleneği sürer.']
  ],
  pamukkale: [
    ['Beyazlık nasıl oluşuyor?', 'Su yüzeye çıkınca içindeki karbondioksit uçar, çözünmüş kireç çökelir. Çökelti önce jel gibi yumuşaktır, zamanla sertleşir.'],
    ['Cehennem kapısı', 'Hierapolis’teki Ploutonion mağarasından boğucu karbondioksit çıkar. Antik ziyaretçiler gazın etkisini kuşlarla sınardı; rahiplerin zehirlenmemesi mucize sayılırdı.'],
    ['Bilinen en eski krank düzeni', 'Değirmenci Ammianos’un lahdinde su çarkıyla çalışan bir taş kesme testeresi betimlenir. Bu kabartma, krank ve biyel kolunun bilinen en eski örneği kabul edilir.'],
    ['Mezarlık ve Aziz Filipus', 'Kentin nekropolü iki kilometreden uzundur ve yaklaşık 1.200 mezar barındırır. Tepedeki 5. yüzyıl yapısı, havari Filipus’un anısına yapılmıştır. Alan 1988’de hem doğal hem kültürel değeriyle UNESCO listesine girdi.']
  ],
  efes: [
    ['Kayıp harika', 'Antik Dünyanın Yedi Harikası’ndan Artemis Tapınağı buradaydı. Bugün yerinde parçalardan yeniden dikilmiş tek bir sütun görülür.'],
    ['Denizden kopan liman', 'Kent bir liman kentiydi. Küçük Menderes’in taşıdığı alüvyon limanı doldurdu; kıyı bugün birkaç kilometre uzaktadır ve bu, kentin terk edilmesinde büyük rol oynadı.'],
    ['Kütüphane aynı zamanda mezar', 'Yapıyı Gaius Julius Aquila, babası Celsus’un anısına yaptırdı; Celsus’un lahdi binanın altındadır. Ayakta gördüğünüz cephe 1970’lerde özgün parçalarla yeniden kuruldu.'],
    ['Yamaç Evler', 'Varlıklı ailelerin mozaikli ve freskli evleri ayrı bir koruma çatısı altındadır. Yerden ısıtma ve akan su, dönemin konforunu gösterir.'],
    ['Hristiyanlıktaki yeri', '431’deki konsil burada toplandı ve Meryem’e "Tanrı doğuran" denmesini kabul etti. Alan 2015’te UNESCO listesine alındı.']
  ],
  sumela: [
    ['Kuruluş anlatısı', 'Geleneğe göre Atinalı keşişler Barnabas ile Sophronios, rüyalarında gördükleri Meryem ikonasının izinden 4. yüzyılın sonunda buraya geldi. Kesin kuruluş tarihi bilinmez.'],
    ['İmparator ve sultan himayesi', 'Trabzon İmparatoru III. Aleksios 1365 tarihli fermanla manastıra özerklik ve vergi muafiyeti verdi. Fatih’in 1461’de Trabzon’u almasından sonra Osmanlı sultanları da bu ayrıcalıkları korudu.'],
    ['Terk edilişi', '1923’teki Türk-Yunan nüfus mübadelesiyle keşişler ayrıldı ve yapı boş kaldı.'],
    ['Yeniden ayin ve onarım', '15 Ağustos 2010’da onlarca yıl sonra ilk ayin yapıldı. 2015’te kaya düşmesi tehlikesi nedeniyle kapatılan alan 2019’dan itibaren bölüm bölüm açıldı.']
  ],
  nemrut: [
    ['Bulunuşu', 'Bilim dünyası alanı 1881’de, Osmanlı için yol araştırması yapan Alman mühendis Karl Sester sayesinde tanıdı. İki yıl sonra Osman Hamdi Bey de burada çalıştı.'],
    ['Bulunamayan mezar', 'Kırma taştan yığılan tepe yaklaşık 49 metre yüksekliğinde ve 152 metre çapındadır. Kralın mezarının altında olduğu düşünülür, ancak bütün araştırmalara karşın mezar odasına ulaşılamadı.'],
    ['Doğu ile Batı’nın tanrıları', 'Heykellerde Yunan ve Pers tanrıları birleştirilir: Zeus-Oromasdes ve Apollon-Mithras gibi. Kral kendini de tanrıların arasına oturtmuştur.'],
    ['Taştaki gökyüzü', 'Aslanlı kabartmada yıldızlar, ay ve üç gezegen yer alır. Dizilişin M.Ö. 62 yılının Temmuz ayına ait bir gökyüzü haritası olduğu düşünülür. Alan 1987’de dünya mirası ilan edildi.']
  ],
  gobeklitepe: [
    ['Gözden kaçan ilk keşif', 'Tepe 1963’teki yüzey araştırmasında görüldü, ama taşların üstü mezar taşı sanıldı. Alman arkeolog Klaus Schmidt 1994’te yeniden inceledi ve ertesi yıl kazıya başladı.'],
    ['Neden bu kadar önemli?', 'Yapanlar avcı-toplayıcıydı; çanak çömlek ve metal henüz yoktu. Bu durum, büyük ortak yapıların ancak yerleşik tarımdan sonra ortaya çıktığı görüşünü sarstı.'],
    ['Taşlardaki hayvanlar', 'Tilki, yaban domuzu, yılan, akbaba ve akrep sık görülür. Bazı sütunlarda kollar, eller ve kemer de işlenmiştir; yani T biçimi büyük olasılıkla insanı temsil eder.'],
    ['Değişen yorumlar', 'Önceleri burada kimsenin yaşamadığı düşünülüyordu. Yeni kazılar ev kalıntıları ve tahıl işleme izleri buldu. Yakındaki Karahantepe’de de benzer dikilitaşlar çıkıyor. Alan 2018’de UNESCO listesine girdi.']
  ],
  aspendos: [
    ['Mimarı biliniyor', 'Yapıyı, imparator Marcus Aurelius döneminde Aspendoslu mimar Zenon tasarladı. Antik yapılarda mimarın adının bilinmesi sık rastlanan bir durum değildir.'],
    ['Neden ayakta kaldı?', 'Selçuklular binayı onarıp kervansaray olarak kullandı; 13. yüzyılda sahne bölümü saraya çevrildi. Sürekli kullanılması yıkılmasını önledi.'],
    ['Ölçüleri', 'Çapı yaklaşık 96 metredir ve oturma yerleri 41 sıradan oluşur.'],
    ['İki mimarın efsanesi', 'Anlatıya göre kral, kızını kente en yararlı eseri yapana verecekti. Biri su kemerlerini, öteki tiyatroyu yaptı. Kentin kuzeyindeki su kemeri kalıntıları bugün de görülebilir.']
  ],
  ishakpasa: [
    ['Kuşaklar süren inşaat', 'İlk taşı 1685’te Çolak Abdi Paşa koydu; yapı adını, işi sürdüren torunlarından İshak Paşa’dan aldı. Harem kapısındaki yazıt bitiş tarihini verir ve aradan neredeyse yüz yıl geçmiştir.'],
    ['İpek Yolu manzarası', 'Doğubayazıt’ın üzerindeki bir tepede, İran’a giden eski ticaret yoluna bakar. Bu konum hem gösteriş hem denetim sağlıyordu.'],
    ['Deprem ve terk ediliş', '1840 depreminde hasar gördü ve bir süre boş kaldı.'],
    ['Cebinizdeki saray', '2005–2009 arasında kullanılan 100 Yeni Türk Lirası’nın arka yüzünde bu yapı vardı. 2000’den beri UNESCO’nun geçici listesindedir.']
  ],
  bodrum_kalesi: [
    ['Adı ve kuleleri', 'Kuruluşundaki adı Aziz Petrus’tan gelen Petronium’du; "Bodrum" sözcüğünün de buradan türediği düşünülür. İngiliz ve İtalyan kuleleri gibi bölümler, onları savunan şövalyelerin uluslarına göre adlandırılır.'],
    ['Duvarlardaki armalar', 'Taşların arasında şövalyelere, komutanlara ve ülkelere ait 249 farklı arma sayılmıştır.'],
    ['Uluburun batığı', 'Müzenin en ünlü buluntusu M.Ö. 14. yüzyılda batan bir ticaret gemisidir. 1982–1995 arasında çıkarılan yükte yaklaşık 10 ton Kıbrıs bakırı ve 1 ton kalay vardı; bu oran tunç yapımına uygundur.'],
    ['Hapishaneden müzeye', '1895’te cezaevi yapıldı. 26 Mayıs 1915’te bir Fransız savaş gemisi burayı topa tuttu ve minaresini yıktı. Müzeye dönüştürme kararı 1960’larda alındı.']
  ],
  selimiye: [
    ['Ölçüleri', 'Kubbenin çapı yaklaşık 31,3 metredir. Minareler 70,9 metre yüksekliğindedir. İkisinin içinde, birbirine rastlamadan çıkılan üç ayrı merdiven bulunur.'],
    ['Paranın kaynağı', '1568–1575 arasındaki inşaatın gideri, Kıbrıs’ın fethinden padişaha düşen ganimet payıyla karşılandı. II. Selim, adını taşıyan yapının bitişini göremeden öldü.'],
    ['Bilerek onarılmayan iz', '1913’teki Edirne kuşatmasında kubbeye top mermisi isabet etti. Atatürk’ün isteğiyle hasarın bir bölümü ibret olsun diye olduğu gibi bırakıldı.'],
    ['Paradaki cami', '1982–1995 arasında kullanılan 10.000 liralık banknotun arkasında yer aldı. Külliyesiyle birlikte 2011’de UNESCO listesine girdi.']
  ],
  izmir_saat: [
    ['Mimarı ve biçimi', 'Kuleyi İzmirli Levanten mimar Raymond Charles Péré tasarladı. 25 metre yüksekliğindedir; sütun başlıkları ve kemerlerinde Kuzey Afrika ile Endülüs etkisi görülür.'],
    ['Çeşmeli taban', 'Tabanın çevresinde daire biçiminde dizilmiş dört şadırvan vardır; yani yapı aynı zamanda bir su anıtıdır.'],
    ['Depremler', '1928 ve 1974 depremlerinin ikisinde de tepe bölümü yıkıldı ve yeniden yapıldı.'],
    ['Çalınan saat', '2016’daki darbe girişimi sırasındaki olaylarda saati çalındı; 2019’da onarımla yerine konuldu. Kule, 1983–1989 arasındaki 500 liralık banknotta da yer aldı.']
  ],
  uzungol: [
    ['Eski adı', 'Yerleşimin yöredeki Rumca (Romeika) adı Şeraho’dur. Bugünkü ad, suyun vadi boyunca uzayan biçiminden gelir.'],
    ['Nerede?', 'Trabzon’un Çaykara ilçesindedir. Kent merkezinden yaklaşık 95, ilçe merkezinden 19 kilometre uzaktadır.'],
    ['Koruma ve beton tartışması', '3 Ekim 1989’da tabiat parkı ilan edildi. 2008’de kıyıya yapılan beton duvar tepki çekti; çevreciler doğal alanın havuza benzediğini söyledi.'],
    ['Hızlı turizmin bedeli', 'Eskiden küçük bir köy olan yerleşim, otel ve dükkânlarla hızla büyüdü. Kalabalıktan uzaklaşmak isteyenler vadinin yukarısındaki yaylalara çıkar.']
  ],
  salda: [
    ['Ölçüleri', 'Burdur’un Yeşilova ilçesindedir. En derin yeri kaynaklarda 184 ile 196 metre arasında verilir; yüzölçümü yaklaşık 44 kilometrekaredir.'],
    ['Canlı kayalar', 'Kıyıdaki beyaz kayaların bir bölümünü mikroplar oluşturur. Mikrobiyalit denen bu yapılar, dünyadaki en eski yaşam izlerinin bugünkü benzerleridir.'],
    ['Bilim insanlarının ilgisi', '2019’da Türk ve Amerikalı araştırmacılar kıyı tortullarını inceledi. Sonuçlar, Perseverance aracının başka bir gezegende nerede yaşam izi arayacağını yorumlamaya yardım etti.'],
    ['Çevresindeki yaşam', 'Kıyıyı saran karaçam ormanlarında tilki, yaban domuzu ve tavşan yaşar; suda yaban ördekleri görülür.']
  ],
  oludeniz: [
    ['Yamaç paraşütü', 'Yaklaşık 2.000 metreye ulaşan dağ denize çok yakındır. Bu yükseklik farkı, burayı Türkiye’nin en gözde yamaç paraşütü noktası yapar; inişler çoğunlukla sahile olur.'],
    ['Likya Yolu buradan başlar', 'Türkiye’nin ilk uzun mesafe yürüyüş yolu yakındaki Ovacık’tan başlayıp Antalya yönüne uzanır. Kate Clow’un tasarladığı rota 1999’da açıldı.'],
    ['Yakındaki sessiz köy', 'Birkaç kilometre ötedeki Kayaköy’ün Rum halkı 1923 mübadelesiyle ayrıldı. Yüzlerce taş ev ve kiliseler o günden beri boştur.'],
    ['Kelebekler Vadisi', 'Dik kayalıklarla çevrili bu koya en kolay ulaşım teknedir. Adını, yazın vadide toplanan kaplan kelebeklerinden alır.']
  ],
  canakkale_abide: [
    ['Projesi ve mimarları', '1944’te açılan yarışmayı Doğan Erginbaş ile İsmail Utkular’ın tasarımı kazandı; mühendislik hesaplarını Ertuğrul Barla yaptı.'],
    ['Halkın parasıyla bitti', 'Temel 19 Nisan 1954’te atıldı, ancak para yetmediği için iş birkaç kez durdu. Milliyet gazetesinin ülke çapındaki bağış kampanyası tamamlanmasını sağladı. Resmî açılış 21 Ağustos 1960’ta yapıldı.'],
    ['Yapının ölçüleri', 'Her sütun 7,5 metre genişliğindedir ve aralarında 10 metre boşluk vardır. Üstlerini 25’e 25 metrelik beton bir plaka örter.'],
    ['Savaş alanından eşyalar', 'Alttaki müzede düğme, kemer tokası, çatal bıçak ve keskin nişancı kalkanı gibi buluntular sergilenir. Anıt, 1993–2005 arasındaki 500.000 liralık banknotta da yer aldı.']
  ],
  truva_ati: [
    ['At, İlyada’da anlatılmaz', 'İlyada, Hektor’un cenazesiyle biter. Tahta at hilesi Odysseia’da kısaca geçer; en ayrıntılı anlatım Romalı şair Vergilius’un Aeneis’indedir.'],
    ['İki ayrı at', 'Ören yerindeki at 1970’lerde ziyaretçiler için yapıldı. Çanakkale kordonundaki ise 2004 yapımı "Truva" filminde kullanılan attır.'],
    ['Schliemann ve kaçırılan hazine', 'Heinrich Schliemann 1870’lerde kazarken aradığı dönemin katmanlarını da tahrip etti. "Priamos’un Hazinesi" dediği buluntuları yurt dışına kaçırdı; aslında bunlar destandaki savaştan yaklaşık bin yıl eskidir. Büyük bölümü bugün Moskova’daki Puşkin Müzesi’ndedir.'],
    ['Dünya mirası', 'Alan 1998’de UNESCO listesine alındı. Yeni müze, 20. yıla denk gelen 2018’de açıldı.']
  ],
  eyfel: [
    ['Asıl tasarımcıları', 'İlk çizim, Eiffel’in şirketinde çalışan mühendisler Maurice Koechlin ile Émile Nouguier’ye aittir. Mimar Stephen Sauvestre kemerleri ekleyip görünüşü zarifleştirdi.'],
    ['Sökülmekten kurtuluşu', 'Yalnızca 20 yıl ayakta kalması planlanmıştı. Tepesine yerleştirilen telsiz antenlerinin askerî değeri anlaşılınca sökülmedi.'],
    ['Rakamlarla yapımı', 'Yaklaşık 18 bin parça 2,5 milyon perçinle birleştirildi ve iş iki yıldan biraz uzun sürdü. Antenlerle birlikte bugünkü yüksekliği 330 metredir.'],
    ['İlk tepkiler', 'Yapım sırasında ünlü sanatçılar bir protesto mektubu yayımlayıp onu "gereksiz ve canavarca" buldu. Birinci katın çevresinde ise 72 Fransız bilim insanının adı yazılıdır.']
  ],
  kolezyum: [
    ['Gerçek adı', 'Romalılar yapıya, onu yaptıran hanedandan dolayı Flavius Amfitiyatrosu derdi. Bugünkü ad, yakınında duran dev Nero heykeline bağlanır.'],
    ['Gölün üstüne kuruldu', 'İmparator Vespasianus, Nero’nun sarayındaki yapay gölü kurutup yerini halka açtı. Bu aynı zamanda siyasi bir mesajdı. İnşaatı oğlu Titus tamamladı.'],
    ['Zeminin altındaki makine', 'Arenanın altında koridorlar, kafesler ve elle çevrilen asansörler vardı. Hayvanlar ve dekorlar kapaklardan bir anda ortaya çıkarılırdı.'],
    ['Güneşlik ve çıkışlar', 'Seyircileri gölgeleyen dev bez örtüyü denizciler yönetirdi. Zemin kattaki 80 kemerli geçit, kalabalığın hızla dağılmasını sağlıyordu.'],
    ['Taşları nereye gitti?', 'Eksik bölümlerin nedeni yalnızca depremler değildir; Orta Çağ’dan sonra taşları sökülüp Roma’daki başka yapılarda kullanıldı.']
  ],
  pisa: [
    ['İki yüzyıla yayılan inşaat', '1173’te başlayan yapım yaklaşık 199 yıl sürdü. Savaşlar yüzünden verilen uzun aralar zeminin oturmasına zaman tanıdı; ara verilmese büyük olasılıkla devrilirdi.'],
    ['Aslında hafif muz biçiminde', '1272’de işe dönen ustalar, dengeyi sağlamak için yeni katların bir yanını daha yüksek ördü. Kule bu yüzden hafifçe kıvrıktır.'],
    ['Nasıl kurtarıldı?', '1990’da 5,5 dereceye varan eğim nedeniyle ziyarete kapatıldı. Çalışmalar sonunda eğim yaklaşık 4 dereceye indi ve kapılar Aralık 2001’de yeniden açıldı.'],
    ['Çanlar ve Galileo', 'Tepede her biri ayrı notada yedi çan bulunur. Galileo’nun buradan iki gülle attığı hikâyesi öğrencisinin yazdığı biyografiye dayanır; kesin kanıtı yoktur.']
  ],
  tac_mahal: [
    ['Kimin için?', 'Mümtaz Mahal, 1631’de on dördüncü çocuğunu doğururken öldü. Yapım ertesi yıl başladı ve külliye yaklaşık 1653’te tamamlandı.'],
    ['Emeği geçenler', 'Baş mimarın Üstad Ahmed Lahorî olduğu kabul edilir. Yaklaşık 20 bin işçi ve zanaatkâr çalıştı.'],
    ['Taş kakma çiçekler', 'Süslemeler boya değildir. Afganistan, Tibet, Çin ve Sri Lanka gibi yerlerden getirilen 28 çeşit değerli ve yarı değerli taş, yüzeye tek tek kakılmıştır.'],
    ['Kara Tac efsanesi', 'Irmağın karşısına siyah bir eş yapılacağı söylentisi gezgin Tavernier’nin yazılarından çıkar. Kanıt sanılan taşların kararmış beyaz taş olduğu anlaşıldı.'],
    ['Şah’ın son yılları', 'Oğlu Evrengzib tarafından tahttan indirilen hükümdar, ömrünün kalanını Agra Kalesi’nde türbeyi uzaktan görerek geçirdi. Ziyaretçiler için not: Cuma günleri kapalıdır.']
  ],
  piramitler: [
    ['Kimler yaptı?', 'Yakındaki işçi köyü ve mezar kazıları, yapanların köle sürüleri değil, beslenen ve ölünce saygıyla gömülen işçi ekipleri olduğunu gösterdi.'],
    ['Binlerce yıllık rekor', 'Keops’un ilk yüksekliği yaklaşık 146,6 metreydi; dış kaplaması söküldüğü için bugün 138 metre kadardır. 3.800 yıla yakın süre dünyanın en yüksek insan yapımı eseri olarak kaldı.'],
    ['Göz yanıltması', 'Ortadaki Kefren daha yüksek görünür, ama aslında biraz daha alçaktır; daha yüksek bir zemine kurulmuştur. Tepesinde özgün düzgün kaplamanın bir bölümü durur.'],
    ['Gömülü gemi', '1954’te Keops’un yanında parçalara ayrılmış, 43 metre uzunluğunda bir sedir gemi bulundu. Firavunun öteki dünya yolculuğu için konduğu düşünülür.'],
    ['Komşusu Sfenks', 'Aslan gövdeli heykel tek parça kayadan oyuldu ve yaklaşık 73 metre uzunluğundadır. Genellikle Kefren dönemine tarihlenir.']
  ],
  akropolis: [
    ['Yaptıranlar', 'Atinalı devlet adamı Perikles’in programıyla yükseldi. Mimarlar İktinos ile Kallikrates’ti; heykelleri Pheidias yönetti.'],
    ['1687 patlaması', 'Osmanlılar tapınağı barut deposu olarak kullanıyordu. Venedik kuşatmasında isabet eden bir top mermisi barutu patlattı ve binanın ortasını yıktı.'],
    ['Tartışmalı mermerler', '19. yüzyılın başında İngiliz elçisi Lord Elgin heykellerin önemli bölümünü Londra’ya götürdü. Yunanistan, British Museum’daki eserleri hâlâ geri istiyor.'],
    ['Taşıyıcı kadınlar', 'Erekhtheion’un balkonunu sütun yerine kadın heykelleri taşır. Alandakiler kopyadır; özgünlerin beşi Atina’daki Akropolis Müzesi’nde, biri Londra’dadır.'],
    ['Değişen kullanımı', 'Tepe yüzyıllar içinde kilise, katedral ve camiye ev sahipliği yaptı. 1987’den beri UNESCO Dünya Mirası Listesi’ndedir.']
  ]
};

export function getExtraFactBlocks(landmarkId) {
  return (EXTRA_FACTS[landmarkId] || []).map(([title, body]) => ({ title, body }));
}

// "15. yüzyıl", "M.Ö. 62", "I. Ahmed" gibi noktalı yazımlarda bölmeden cümlelere ayırır
export function splitSentences(text) {
  return String(text || '')
    .split(/(?<=[.!?…]["”’)]?)(?<!(?:^|[^\p{L}\p{N}])(?:\p{N}{1,2}|\p{Lu}|[IVX]{1,5}|Dr|St|Hz|vb|yy)\.)\s+/u)
    .map((s) => s.trim())
    .filter(Boolean);
}

const STOP_WORDS = new Set([
  'olan', 'olarak', 'için', 'ile', 'daha', 'gibi', 'kadar', 'sonra', 'önce', 'bugün', 'bunun', 'yılında', 'yaklaşık', 'tarafından'
]);

function contentWords(text) {
  const words = String(text || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/(\d)[.,](?=\d)/g, '$1')
    .replace(/['’]\p{L}+/gu, '')
    .match(/[\p{L}\p{N}]+/gu) || [];
  return new Set(
    words.filter((w) => (/\d/.test(w) || w.length > 3) && !STOP_WORDS.has(w)).map((w) => w.slice(0, 5))
  );
}

// Ekranda zaten yazan (veya metnin içinde daha önce geçen) cümleleri çıkarır
export function removeRepeated(blocks, shownTexts) {
  const seen = shownTexts.flatMap(splitSentences).map(contentWords).filter((s) => s.size > 0);
  const result = [];
  for (const { title, body } of blocks) {
    const paragraphs = [];
    for (const paragraph of String(body || '').split(/\n+/)) {
      const kept = [];
      for (const sentence of splitSentences(paragraph)) {
        const words = contentWords(sentence);
        const isRepeat =
          words.size > 0 &&
          seen.some((s) => {
            let common = 0;
            for (const w of words) if (s.has(w)) common += 1;
            return common / words.size >= 0.7;
          });
        if (isRepeat) continue;
        kept.push(sentence);
        if (words.size > 2) seen.push(words);
      }
      if (kept.length) paragraphs.push(kept.join(' '));
    }
    const text = paragraphs.join('\n');
    if (text.length > 20) result.push({ title, body: text });
  }
  return result;
}

export function blocksToText(blocks, maxChars = 5000) {
  let total = 0;
  const parts = [];
  for (const { title, body } of blocks) {
    let text = body;
    if (total + text.length > maxChars) {
      const kept = [];
      let size = total;
      for (const s of splitSentences(body)) {
        if (size + s.length > maxChars) break;
        kept.push(s);
        size += s.length + 1;
      }
      text = kept.join(' ');
    }
    if (!text) break;
    parts.push(`${title}\n${text}`);
    total += text.length;
    if (text !== body) break;
  }
  return parts.join('\n\n');
}
