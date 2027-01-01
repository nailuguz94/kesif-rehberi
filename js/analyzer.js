import { extractExifFromFile } from './exif.js';
import {
  EXTRAS_VERSION,
  blocksToText,
  getExtraFactBlocks,
  removeRepeated,
  splitSentences
} from './extras.js';
import { findPlaceRecord, foldText, listProvinces, loadPlaces } from './places.js';

const GEMINI_KEY_STORAGE = 'kesif_gemini_api_key';
const TRANSFORMERS_CDN =
  'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';
const CLIP_MODEL_ID = 'Xenova/clip-vit-base-patch16';

// Curated landmarks with rich visual prompts for CLIP + verified Turkish metadata
const KNOWN_LANDMARKS = [
  {
    id: 'ayasofya',
    wikiTitle: 'Ayasofya',
    keywords: ['ayasofya', 'hagia sophia'],
    visualPrompt:
      'a photograph of Hagia Sophia in Istanbul, massive Byzantine central dome, terracotta and cream walls, four Ottoman minarets or vast domed interior with chandeliers and Islamic calligraphy medallions',
    placeName: 'Ayasofya-i Kebir Cami-i Şerifi',
    category: 'Tarihi Yapı ve Dünya Mirası',
    locationLabel: 'Fatih, İstanbul',
    shortSummary:
      '537 yılında inşa edilen Ayasofya; dev kubbesi, Bizans mozaikleri ve Osmanlı hat sanatı eserleriyle dünyanın en önemli tarihi yapılarından biridir.',
    visitTip: 'Sabah erken saatlerde gitmek hem ışığı yakalamak hem de kalabalık olmadan sakin gezmek için idealdir.',
    bestTime: 'Sabah 09:00 - 10:30 arası',
    funFact: 'Ana kubbesi yerden 55,6 metre yüksekliktedir ve inşa edildiği dönemde mühendislik harikası kabul edilmiştir.'
  },
  {
    id: 'sultanahmet',
    wikiTitle: 'Sultanahmet Camii',
    keywords: ['sultanahmet', 'blue mosque'],
    visualPrompt:
      'a photograph of the Blue Mosque Sultanahmet Camii in Istanbul, cascading grey lead domes, six slender minarets, courtyard or blue Iznik tile interior',
    placeName: 'Sultanahmet Camii',
    category: 'Tarihi Cami ve Külliye',
    locationLabel: 'Fatih, İstanbul',
    shortSummary:
      '1609–1616 yılları arasında Sedefkâr Mehmed Ağa tarafından inşa edilen Sultanahmet Camii, altı minaresi ve mavi İznik çinileriyle İstanbul’un simgelerindendir.',
    visitTip: 'Namaz vakitleri dışında ziyaret etmeniz önerilir; avlu ve dış cephe fotoğrafı için Sultanahmet Meydanı harika açı sunar.',
    bestTime: 'Sabah erken veya ikindi saatleri',
    funFact: 'İç mekânı süsleyen 20 binden fazla el yapımı İznik çinisi nedeniyle yabancılar tarafından "Mavi Cami" olarak anılır.'
  },
  {
    id: 'galata',
    wikiTitle: 'Galata Kulesi',
    keywords: ['galata'],
    visualPrompt:
      'a photograph of Galata Tower in Istanbul, tall cylindrical medieval stone tower with arched top windows and dark conical pointed roof',
    placeName: 'Galata Kulesi',
    category: 'Tarihi Kule ve Seyir Noktası',
    locationLabel: 'Beyoğlu, İstanbul',
    shortSummary:
      '1348’de Cenevizliler tarafından taş olarak inşa edilen Galata Kulesi, 360 derecelik panoramik İstanbul manzarası sunar.',
    visitTip: 'Gün batımından yaklaşık 45 dakika önce çıkarak hem gündüz ışığını hem de akşam aydınlanan İstanbul’u görebilirsiniz.',
    bestTime: 'İlkbahar ve sonbahar gün batımı saatleri',
    funFact: 'Kulenin alt katlarındaki taş duvar kalınlığı yaklaşık 3,75 metredir.'
  },
  {
    id: 'kiz_kulesi',
    wikiTitle: 'Kız Kulesi',
    keywords: ['kiz kulesi', 'kız kulesi', 'maiden tower'],
    visualPrompt:
      'a photograph of Maiden Tower Kiz Kulesi, small white historic tower on a tiny rocky island in the middle of the Bosphorus sea in Istanbul',
    placeName: 'Kız Kulesi',
    category: 'Tarihi Ada Kulesi',
    locationLabel: 'Üsküdar, İstanbul',
    shortSummary:
      'İstanbul Boğazı’nın Marmara’ya açılan noktasındaki küçük ada üzerinde yükselen Kız Kulesi, Antik Çağ’dan günümüze ulaşan simgesel bir yapıdır.',
    visitTip: 'Üsküdar Salacak sahilinden özellikle gün batımında kulenin ve Tarihi Yarımada’nın silueti net biçimde izlenebilir.',
    bestTime: 'Gün batımı saatleri',
    funFact: 'Tarih boyunca gümrük istasyonu, savunma kalesi, karantina noktası ve deniz feneri olarak kullanılmıştır.'
  },
  {
    id: 'topkapi',
    wikiTitle: 'Topkapı Sarayı',
    keywords: ['topkapi', 'topkapı'],
    visualPrompt:
      'a photograph of Topkapi Palace in Istanbul, Bab-us Selam twin pointed-roof stone gate towers, Ottoman palace courtyards and tiled pavilions',
    placeName: 'Topkapı Sarayı',
    category: 'Tarihi Saray ve Müze',
    locationLabel: 'Fatih, İstanbul',
    shortSummary:
      '15. yüzyıldan 19. yüzyıla kadar Osmanlı İmparatorluğu’nun idare merkezi ve padişahların ikametgâhı olan tarihi saray kompleksi.',
    visitTip: 'Saray alanı çok geniş olduğundan Harem bölümü dâhil en az 2–3 saat ayırmanız önerilir.',
    bestTime: 'Sabah açılış saatleri (09:00)',
    funFact: 'Sarayın mutfaklarında geçmişte binlerce kişiye aynı anda yemek pişirilebiliyordu.'
  },
  {
    id: 'dolmabahce',
    wikiTitle: 'Dolmabahçe Sarayı',
    keywords: ['dolmabahce', 'dolmabahçe'],
    visualPrompt:
      'a photograph of Dolmabahce Palace in Istanbul, long ornate white neo-baroque Ottoman palace facade right along the Bosphorus waterfront or its ornate clock tower',
    placeName: 'Dolmabahçe Sarayı',
    category: 'Tarihi Saray ve Müze',
    locationLabel: 'Beşiktaş, İstanbul',
    shortSummary:
      '1856 yılında tamamlanan Dolmabahçe Sarayı, Boğaz kıyısındaki görkemli cephesi, Kristal Merdivenleri ve Atatürk’ün son günlerini geçirdiği odasıyla ünlüdür.',
    visitTip: 'Pazartesi günleri kapalı olabileceğinden ziyaret öncesi açık saatleri kontrol edin.',
    bestTime: 'Hafta içi sabah saatleri',
    funFact: 'Sarayın Muayede Salonu’nda yaklaşık 4,5 ton ağırlığında dev bir kristal avize yer alır.'
  },
  {
    id: 'yerebatan',
    wikiTitle: 'Yerebatan Sarnıcı',
    keywords: ['yerebatan', 'basilica cistern'],
    visualPrompt:
      'a photograph of Basilica Cistern Yerebatan Sarnici underground dimly lit columns reflected in shallow water, warm amber lighting',
    placeName: 'Yerebatan Sarnıcı',
    category: 'Tarihi Yeraltı Sarnıcı',
    locationLabel: 'Fatih, İstanbul',
    shortSummary:
      '532 yılında İmparator I. Justinianus tarafından yaptırılan Yerebatan Sarnıcı, 336 mermer sütunu ve Medusa başlarıyla ünlü Bizans su sarnıcıdır.',
    visitTip: 'İçerisi loş olduğu için flaşsız gece/düşük ışık çekimi yapmanız atmosferi korur.',
    bestTime: 'Öğle saatleri veya akşamüstü',
    funFact: 'Sarnıç yaklaşık 80 bin ton su depolama kapasitesine sahip olacak şekilde inşa edilmiştir.'
  },
  {
    id: 'suleymaniye',
    wikiTitle: 'Süleymaniye Camii',
    keywords: ['suleymaniye', 'süleymaniye'],
    visualPrompt:
      'a photograph of Suleymaniye Mosque in Istanbul, grand classical Ottoman mosque with four minarets on a hilltop overlooking the Golden Horn',
    placeName: 'Süleymaniye Camii',
    category: 'Tarihi Cami ve Külliye',
    locationLabel: 'Fatih, İstanbul',
    shortSummary:
      'Mimar Sinan’ın "kalfalık eserim" dediği Süleymaniye Camii, Haliç’e bakan tepede yer alan Osmanlı klasik mimarisinin başyapıtıdır.',
    visitTip: 'Caminin arka bahçe terasından Haliç ve Boğaz manzarasını izleyebilirsiniz.',
    bestTime: 'Sabah veya gün batımına yakın',
    funFact: 'Mimar Sinan, akustik ve is toplama amacıyla yapıda özel hava akımı ve devekuşu yumurtası detayları kullanmıştır.'
  },
  {
    id: 'rumeli_hisari',
    wikiTitle: 'Rumeli Hisarı',
    keywords: ['rumeli hisari', 'rumeli hisarı'],
    visualPrompt:
      'a photograph of Rumeli Hisari fortress on a green slope beside the Bosphorus strait, medieval stone castle walls and cylindrical towers',
    placeName: 'Rumeli Hisarı',
    category: 'Tarihi Kale',
    locationLabel: 'Sarıyer, İstanbul',
    shortSummary:
      '1452 yılında Fatih Sultan Mehmet tarafından İstanbul’un fethi hazırlıkları kapsamında Boğaz’ın en dar noktasına dört ay gibi kısa sürede yaptırılan kale.',
    visitTip: 'Hisarın üst burçlarına çıkarken rahat tabanlı ayakkabı giymeniz faydalıdır.',
    bestTime: 'İlkbahar ve sonbahar öğleden sonra',
    funFact: 'Boğaz’ın karşısındaki Anadolu Hisarı ile birlikte deniz geçişlerini kontrol etmek için konumlandırılmıştır.'
  },
  {
    id: 'bogazici_koprusu',
    wikiTitle: '15 Temmuz Şehitler Köprüsü',
    keywords: ['bogazici', 'boğaziçi', 'sehitler koprusu', 'bosphorus bridge'],
    visualPrompt:
      'a photograph of the Bosphorus suspension bridge in Istanbul connecting Europe and Asia across blue water with Ortakoy mosque or shoreline',
    placeName: '15 Temmuz Şehitler Köprüsü (Boğaziçi Köprüsü)',
    category: 'Tarihi / Simge Köprü',
    locationLabel: 'İstanbul Boğazı',
    shortSummary:
      '1973 yılında açılan ve İstanbul’da Asya ile Avrupa kıtalarını birbirine bağlayan ilk asma köprüdür.',
    visitTip: 'Ortaköy Meydanı veya Beylerbeyi sahilinden köprünün en güzel fotoğrafları çekilebilir.',
    bestTime: 'Gün batımı ve akşam aydınlatma saatleri',
    funFact: 'Açıldığı yıl Avrupa ve Asya’yı karayoluyla birleştiren ilk modern asma köprü olarak tarihe geçmiştir.'
  },
  {
    id: 'anitkabir',
    wikiTitle: 'Anıtkabir',
    keywords: ['anitkabir', 'anıtkabir'],
    visualPrompt:
      'a photograph of Anitkabir Ataturk mausoleum in Ankara, monumental beige limestone rectangular building with tall square colonnade pillars and wide ceremonial plaza',
    placeName: 'Anıtkabir',
    category: 'Anıt Mezar ve Müze',
    locationLabel: 'Çankaya, Ankara',
    shortSummary:
      'Türkiye Cumhuriyeti’nin kurucusu Mustafa Kemal Atatürk’ün ebedî istirahatgâhı olan Anıtkabir, Aslanlı Yol, Tören Meydanı ve Mozole bölümlerinden oluşur.',
    visitTip: 'Mozole altındaki Atatürk ve Kurtuluş Savaşı Müzesi’ni gezmek için en az 1,5 saat ayırın.',
    bestTime: 'Sabah saatleri',
    funFact: 'Aslanlı Yol’daki taşlar ziyaretçilerin başını öne eğip saygıyla yürümesini sağlayacak şekilde aralıklı döşenmiştir.'
  },
  {
    id: 'kapadokya',
    wikiTitle: 'Kapadokya',
    keywords: ['kapadokya', 'cappadocia', 'goreme', 'göreme', 'uchisar', 'uçhisar', 'peribaca'],
    visualPrompt:
      'a photograph of Cappadocia Turkey, volcanic tuff fairy chimneys rock cones, cave dwellings, or colorful hot air balloons floating over valleys at sunrise',
    placeName: 'Kapadokya ve Peri Bacaları',
    category: 'Doğal Güzellik ve Tarihi Ören Yeri',
    locationLabel: 'Nevşehir, Kapadokya',
    shortSummary:
      'Volkanik tüflerin doğal aşınmasıyla oluşan peri bacaları, kaya oyma kiliseler ve yer altı şehirleriyle UNESCO Dünya Mirası alanıdır.',
    visitTip: 'Vadilerde yürüyüş için tabanı kaymayan rahat ayakkabı ve sabah serinliği için ince bir hırka alın.',
    bestTime: 'Nisan - Haziran ve Eylül - Ekim ayları',
    funFact: 'Bölgedeki yer altı şehirleri binlerce insanın yaşayabileceği derin havalandırma bacalarına ve sürgü taş kapılara sahiptir.'
  },
  {
    id: 'pamukkale',
    wikiTitle: 'Pamukkale',
    keywords: ['pamukkale', 'traverten', 'hierapolis'],
    visualPrompt:
      'a photograph of Pamukkale white calcium travertine terraces and bright turquoise thermal water pools cascading down a hillside in Turkey',
    placeName: 'Pamukkale Travertenleri ve Hierapolis',
    category: 'Doğal Güzellik ve Antik Kent',
    locationLabel: 'Denizli, Türkiye',
    shortSummary:
      'Sıcak termal suların bıraktığı beyaz kalsiyum karbonat mineralleriyle oluşan traverten terasları ve hemen yanındaki antik Hierapolis kenti.',
    visitTip: 'Travertenleri korumak için alana yalın ayakla girilir; ayakkabılarınızı koymak için yanınızda bez çanta taşıyabilirsiniz.',
    bestTime: 'Mayıs - Haziran veya Eylül - Ekim',
    funFact: 'Travertenlerden akan termal suyun sıcaklığı yıl boyunca yaklaşık 35 derece civarındadır.'
  },
  {
    id: 'efes',
    wikiTitle: 'Efes',
    keywords: ['efes', 'ephesus', 'celsus'],
    visualPrompt:
      'a photograph of the ancient Library of Celsus facade in Ephesus Turkey with two-story Corinthian marble columns, statues, or ancient marble street and theatre',
    placeName: 'Efes Antik Kenti',
    category: 'Tarihi Antik Kent',
    locationLabel: 'Selçuk, İzmir',
    shortSummary:
      'Antik dünyanın en önemli kentlerinden olan Efes; Celsus Kütüphanesi, 25 bin kişilik Büyük Tiyatro ve mermer caddeleriyle ünlüdür.',
    visitTip: 'Açık alan gölgesiz olduğu için yazın şapka ve su bulundurun; üst kapıdan girip aşağı doğru yürümek çok daha rahattır.',
    bestTime: 'İlkbahar ve sonbahar sabah saatleri',
    funFact: 'Celsus Kütüphanesi bir zamanlar yaklaşık 12.000 rulo el yazmasına ev sahipliği yapıyordu.'
  },
  {
    id: 'sumela',
    wikiTitle: 'Sümela Manastırı',
    keywords: ['sumela', 'sümela'],
    visualPrompt:
      'a photograph of Sumela Monastery built directly into a steep sheer rocky cliff face surrounded by lush green pine forest mountains in Trabzon',
    placeName: 'Sümela Manastırı',
    category: 'Tarihi Manastır ve Doğa',
    locationLabel: 'Maçka, Trabzon',
    shortSummary:
      'Altındere Vadisi’nde dik bir kaya yamacına oyulmuş freskli şapelleri ve orman manzarasıyla ünlü tarihi manastır.',
    visitTip: 'Yüksek rakım nedeniyle yaz aylarında bile serin ve sisli olabilir; yanınızda ince yağmurluk bulundurun.',
    bestTime: 'Haziran - Eylül arası',
    funFact: 'Manastır deniz seviyesinden yaklaşık 1.150 metre yükseklikte, vadi tabanından 300 metre yukarıda kurulmuştur.'
  },
  {
    id: 'nemrut',
    wikiTitle: 'Nemrut Dağı',
    keywords: ['nemrut'],
    visualPrompt:
      'a photograph of Mount Nemrut Turkey, giant ancient carved limestone stone heads and statues sitting on a rocky mountain summit',
    placeName: 'Nemrut Dağı Milli Parkı',
    category: 'Tarihi ve Arkeolojik Alan',
    locationLabel: 'Kâhta, Adıyaman',
    shortSummary:
      'Kommagene Kralı I. Antiochos’un M.Ö. 1. yüzyılda yaptırdığı dev kireçtaşı heykeller ve tümülüsten oluşan UNESCO Dünya Mirası alanı.',
    visitTip: 'Gün doğumu ve gün batımında zirve çok rüzgârlı ve serin olur; kalın bir üstlük almanız önerilir.',
    bestTime: 'Mayıs - Ekim arası gün doğumu veya gün batımı',
    funFact: '2.150 metre rakımdaki tümülüsün doğu ve batı teraslarında 8–10 metrelik heykeller yer alır.'
  },
  {
    id: 'gobeklitepe',
    wikiTitle: 'Göbeklitepe',
    keywords: ['gobeklitepe', 'göbeklitepe'],
    visualPrompt:
      'a photograph of Gobeklitepe archaeological excavation site with circular stone walls and ancient T-shaped carved limestone pillars under a protective canopy roof',
    placeName: 'Göbeklitepe',
    category: 'Tarihi ve Arkeolojik Alan',
    locationLabel: 'Haliliye, Şanlıurfa',
    shortSummary:
      'M.Ö. 9600–8200 yıllarına tarihlenen, T biçimli dikilitaşlarıyla bilinen dünyanın en eski anıtsal tapınak ve toplanma alanlarından biri.',
    visitTip: 'Ören yeri girişindeki müze ve canlandırma alanını gezdikten sonra yürüme yolunu takip edin.',
    bestTime: 'Mart - Mayıs ve Eylül - Kasım',
    funFact: 'Dikilitaşların üzerindeki kabartmalar, yazının icadından binlerce yıl önce yapılmıştır.'
  },
  {
    id: 'aspendos',
    wikiTitle: 'Aspendos',
    keywords: ['aspendos'],
    visualPrompt:
      'a photograph of Aspendos ancient Roman stone amphitheatre with semicircular tiered stone seating and tall intact stage wall',
    placeName: 'Aspendos Antik Tiyatrosu',
    category: 'Tarihi Antik Tiyatro',
    locationLabel: 'Serik, Antalya',
    shortSummary:
      'M.S. 2. yüzyılda inşa edilen ve günümüze kadar sahne binasıyla birlikte en iyi korunmuş Roma antik tiyatrolarından biri.',
    visitTip: 'Tiyatronun üst sıralarına çıkarak akustiği ve sahne yapısının bütünlüğünü gözlemleyebilirsiniz.',
    bestTime: 'İlkbahar ve sonbahar',
    funFact: 'Yaklaşık 15 bin kişilik tiyatro, kusursuz akustiği sayesinde günümüzde de konserlere ev sahipliği yapar.'
  },
  {
    id: 'ishakpasa',
    wikiTitle: 'İshak Paşa Sarayı',
    keywords: ['ishak pasa', 'ishak paşa'],
    visualPrompt:
      'a photograph of Ishak Pasha Palace in Dogubayazit, tan stone Ottoman palace complex with dome and single minaret perched on a barren mountain ridge',
    placeName: 'İshak Paşa Sarayı',
    category: 'Tarihi Saray ve Külliye',
    locationLabel: 'Doğubayazıt, Ağrı',
    shortSummary:
      '1784’te tamamlanan, Osmanlı, Selçuklu ve Barok mimari unsurları birleştiren tarihî saray ve külliye yapısı.',
    visitTip: 'Yüksek rakım nedeniyle yazın bile rüzgâr serin olabilir.',
    bestTime: 'Mayıs - Eylül arası öğleden sonra',
    funFact: 'Yapıda dönemi için oldukça ileri bir taş borulu merkezi ısıtma sistemi izleri bulunmaktadır.'
  },
  {
    id: 'bodrum_kalesi',
    wikiTitle: 'Bodrum Kalesi',
    keywords: ['bodrum kalesi', 'st peter'],
    visualPrompt:
      'a photograph of Bodrum Castle medieval stone fortress with square towers on a rocky peninsula surrounded by turquoise Aegean sea and boats',
    placeName: 'Bodrum Kalesi',
    category: 'Tarihi Kale ve Müze',
    locationLabel: 'Bodrum, Muğla',
    shortSummary:
      '15. yüzyılda St. Jean Şövalyeleri tarafından inşa edilen ve günümüzde Sualtı Arkeoloji Müzesi’ne ev sahipliği yapan kıyı kalesi.',
    visitTip: 'Kale burçlarından Bodrum marinayı ve Kos yönündeki denizi izleyebilirsiniz.',
    bestTime: 'Sabah veya akşamüstü',
    funFact: 'Kalenin yapımında Halikarnas Mozolesi’nden alınan bazı taş bloklar da kullanılmıştır.'
  },
  {
    id: 'selimiye',
    wikiTitle: 'Selimiye Camii',
    keywords: ['selimiye'],
    visualPrompt:
      'a photograph of Selimiye Mosque in Edirne with four very tall slender fluted minarets framing a single monumental central dome',
    placeName: 'Selimiye Camii',
    category: 'Tarihi Cami ve Dünya Mirası',
    locationLabel: 'Edirne, Türkiye',
    shortSummary:
      'Mimar Sinan’ın "ustalık eserim" olarak nitelendirdiği, tek büyük kubbesi ve dört ince minaresiyle UNESCO Dünya Mirası olan cami.',
    visitTip: 'Müezzin mahfili altındaki mermer sütunda yer alan ünlü ters lale motifini inceleyebilirsiniz.',
    bestTime: 'Sabah ve ikindi saatleri',
    funFact: 'Kubbesi sekiz büyük fil ayağı üzerine oturtularak iç mekânda kesintisiz bir ferahlık sağlanmıştır.'
  },
  {
    id: 'izmir_saat',
    wikiTitle: 'İzmir Saat Kulesi',
    keywords: ['saat kulesi', 'konak'],
    visualPrompt:
      'a photograph of Izmir Clock Tower ornate four-tiered Ottoman stone tower with pointed dome and fountains in Konak Square near palm trees',
    placeName: 'İzmir Saat Kulesi',
    category: 'Tarihi Anıt',
    locationLabel: 'Konak, İzmir',
    shortSummary:
      '1901 yılında Sultan II. Abdülhamid’in tahta çıkışının 25. yılı anısına Konak Meydanı’nda inşa edilen İzmir’in simge kulesi.',
    visitTip: 'Kordon yürüyüşü ve Tarihi Kemeraltı Çarşısı gezisiyle kolayca birleştirilebilir.',
    bestTime: 'Gün batımı saatleri',
    funFact: 'Kuledeki saatin Alman İmparatoru II. Wilhelm tarafından hediye edildiği bilinmektedir.'
  },
  {
    id: 'uzungol',
    wikiTitle: 'Uzungöl',
    keywords: ['uzungol', 'uzungöl'],
    visualPrompt:
      'a photograph of Uzungol lake in Trabzon, tranquil mountain lake nestled between steep pine-covered mountains with a two-minaret mosque on the shore',
    placeName: 'Uzungöl',
    category: 'Doğal Güzellik ve Yayla',
    locationLabel: 'Çaykara, Trabzon',
    shortSummary:
      'Heyelan sonucu oluşmuş doğa harikası gölü, dik yamaçlı çam ormanları ve sisli yayla atmosferiyle ünlü Karadeniz turizm merkezi.',
    visitTip: 'Göl çevresindeki seyir terasından yukarıdan panoramik fotoğraf çekebilirsiniz.',
    bestTime: 'Mayıs - Ekim arası sabah saatleri',
    funFact: 'Göl, Haldizen Deresi’nin önünün yamaçtan düşen kayalarla kapanması sonucu doğal olarak oluşmuştur.'
  },
  {
    id: 'salda',
    wikiTitle: 'Salda Gölü',
    keywords: ['salda'],
    visualPrompt:
      'a photograph of Lake Salda in Turkey, brilliant turquoise and bright blue lake water with stark white sandy mineral beaches',
    placeName: 'Salda Gölü',
    category: 'Doğal Güzellik ve Krater Gölü',
    locationLabel: 'Yeşilova, Burdur',
    shortSummary:
      'Beyaz hidromanyezit kumları ve berrak turkuaz sularıyla Türkiye’nin en derin ve en temiz tektonik göllerinden biri.',
    visitTip: 'Hassas beyaz kum dokusunu korumak için koruma şeritleri ve belirlenen yürüyüş alanları dışına çıkmayın.',
    bestTime: 'Mayıs - Eylül sabah saatleri',
    funFact: 'Göl tabanındaki mineral yapısı Mars’taki Jezero Krateri ile bilimsel benzerlikler taşımaktadır.'
  },
  {
    id: 'oludeniz',
    wikiTitle: 'Ölüdeniz',
    keywords: ['oludeniz', 'ölüdeniz'],
    visualPrompt:
      'a photograph of Oludeniz Blue Lagoon in Fethiye Turkey viewed from above, curving white sandbar and calm turquoise lagoon surrounded by green mountains',
    placeName: 'Ölüdeniz ve Mavi Lagün',
    category: 'Doğal Güzellik ve Kıyı',
    locationLabel: 'Fethiye, Muğla',
    shortSummary:
      'Durgun turkuaz lagünü, çam ormanlarıyla kaplı Babadağ etekleri ve altın renkli kumsalıyla dünyaca ünlü doğal koy.',
    visitTip: 'Babadağ seyir noktalarından veya kıyıdaki tepelerden lagün kıvrımını izlemek çok etkileyicidir.',
    bestTime: 'Mayıs - Ekim arası',
    funFact: 'Lagün kısmı neredeyse hiç dalga almadığı için adını buradaki durgun sudan almıştır.'
  },
  {
    id: 'canakkale_abide',
    wikiTitle: 'Çanakkale Şehitleri Abidesi',
    keywords: ['abide', 'canakkale sehit', 'çanakkale şehit'],
    visualPrompt:
      'a photograph of Canakkale Martyrs Memorial Abide, huge four-pillared stone monument with flat square roof overlooking the sea in Gallipoli',
    placeName: 'Çanakkale Şehitleri Abidesi',
    category: 'Tarihi Anıt ve Milli Park',
    locationLabel: 'Eceabat, Çanakkale',
    shortSummary:
      'Çanakkale Savaşları’nda hayatını kaybeden şehitlerin anısına Gelibolu Yarımadası’nın Morto Koyu sırtlarında yükselen 41,7 metrelik anıt.',
    visitTip: 'Tarihi Yarımada’daki müze ve siper alanlarını rehber eşliğinde veya bilgilendirme panolarını okuyarak gezebilirsiniz.',
    bestTime: 'İlkbahar ve sonbahar',
    funFact: 'Dört ayak üzerinde yükselen yapı, uzaktan bakıldığında Mehmetçik’i simgeleyen "M" harfi formunu oluşturur.'
  },
  {
    id: 'truva_ati',
    wikiTitle: 'Truva Atı',
    keywords: ['truva', 'trojan horse'],
    visualPrompt:
      'a photograph of the large wooden Trojan Horse sculpture monument in Canakkale or Troy archaeological site',
    placeName: 'Truva Atı ve Troya Ören Yeri',
    category: 'Tarihi ve Mitolojik Miras',
    locationLabel: 'Çanakkale, Türkiye',
    shortSummary:
      'Homeros’un İlyada destanına konu olan antik Troya kenti ve Çanakkale’deki simgesel tahta Truva Atı heykeli.',
    visitTip: 'Troya Ören Yeri’nin hemen girişindeki Troya Müzesi’ni de gezi planınıza ekleyin.',
    bestTime: 'İlkbahar ve sonbahar',
    funFact: 'Troya antik kentinde üst üste dokuz farklı tarihsel yerleşim katmanı tespit edilmiştir.'
  }
];

// Generic historic/natural categories (used when image IS a monument/nature, but NOT a known specific landmark)
const GENERIC_SCENE_LABELS = [
  {
    id: 'generic_mosque_church',
    kind: 'generic',
    visualPrompt:
      'a photograph of an ordinary or local mosque, minaret, church, cathedral, or domed religious building',
    title: 'Tarihi veya Dini Yapı (Kesin Adı Doğrulanamadı)',
    category: 'Görsel Ön Analiz • Cami / Dini Mimari',
    detectedDesc: 'Kubbeli, minareli veya dini mimari özellikleri taşıyan bir yapı'
  },
  {
    id: 'generic_historic_stone',
    kind: 'generic',
    visualPrompt:
      'a photograph of unidentified ancient stone ruins, castle walls, stone bridge, arch, or historic monument',
    title: 'Tarihi Taş Yapı / Ören Yeri (Kesin Adı Doğrulanamadı)',
    category: 'Görsel Ön Analiz • Tarihi Mimari',
    detectedDesc: 'Taş duvarlar, kemer veya kalıntı dokuları barındıran tarihi bir yapı'
  },
  {
    id: 'generic_museum_indoor',
    kind: 'generic',
    visualPrompt:
      'a photograph of a museum interior, gallery, display cases, historical sculptures, paintings, or archaeological artifacts',
    title: 'Müze / Sergi İç Mekânı (Kesin Yer Doğrulanamadı)',
    category: 'Görsel Ön Analiz • Müze / İç Mekân',
    detectedDesc: 'Müze salonu, vitrin veya sergilenen kültürel eserler'
  },
  {
    id: 'generic_forest_mountain',
    kind: 'generic',
    visualPrompt:
      'a photograph of a forest, green trees, mountain peaks, valley, canyon, or countryside nature landscape',
    title: 'Doğa / Orman / Dağ Manzarası (Konum Doğrulanamadı)',
    category: 'Görsel Ön Analiz • Doğal Manzara',
    detectedDesc: 'Ağaçlık alan, dağ silsilesi veya vadi doğa manzarası'
  },
  {
    id: 'generic_water_lake',
    kind: 'generic',
    visualPrompt:
      'a photograph of a waterfall, river, stream, or freshwater lake surrounded by rocks or trees',
    title: 'Göl, Akarsu veya Şelale Manzarası (Konum Doğrulanamadı)',
    category: 'Görsel Ön Analiz • Su ve Doğa',
    detectedDesc: 'Göl, dere veya şelale içeren doğal su alanı'
  },
  {
    id: 'generic_coast_sea',
    kind: 'generic',
    visualPrompt:
      'a photograph of a sea coast, sandy beach, rocky bay, harbor, boats, or ocean horizon',
    title: 'Kıyı, Deniz veya Koy Manzarası (Konum Doğrulanamadı)',
    category: 'Görsel Ön Analiz • Kıyı ve Deniz',
    detectedDesc: 'Deniz kıyısı, koy veya sahil manzarası'
  },
  {
    id: 'generic_urban_street',
    kind: 'generic',
    visualPrompt:
      'a photograph of an ordinary city street, modern apartment buildings, shops, plaza, or urban skyline',
    title: 'Şehir / Sokak Görünümü (Konum Doğrulanamadı)',
    category: 'Görsel Ön Analiz • Şehir / Yapılar',
    detectedDesc: 'Şehir içi sokak, bina veya meydan görünümü'
  }
];

// Non-landmark categories so the app NEVER hallucinates a monument on unrelated photos
const NON_LANDMARK_LABELS = [
  {
    id: 'non_person',
    kind: 'non_landmark',
    visualPrompt:
      'a photograph of a person, human face, selfie, portrait, or group of people',
    subjectLabel: 'Kişi / Portre Fotoğrafı'
  },
  {
    id: 'non_food',
    kind: 'non_landmark',
    visualPrompt:
      'a photograph of food, a meal on a plate, dessert, coffee cup, or drink on a table',
    subjectLabel: 'Yiyecek / İçecek'
  },
  {
    id: 'non_animal',
    kind: 'non_landmark',
    visualPrompt:
      'a close-up photograph of an animal, cat, dog, bird, or pet',
    subjectLabel: 'Hayvan / Canlı'
  },
  {
    id: 'non_vehicle',
    kind: 'non_landmark',
    visualPrompt:
      'a photograph of a car, motorcycle, bus, truck, bicycle, or vehicle',
    subjectLabel: 'Taşıt / Araç'
  },
  {
    id: 'non_room',
    kind: 'non_landmark',
    visualPrompt:
      'a photograph of an indoor home room, bedroom, living room, office desk, sofa, or household furniture',
    subjectLabel: 'Ev veya Ofis İç Mekânı'
  },
  {
    id: 'non_screen_doc',
    kind: 'non_landmark',
    visualPrompt:
      'a computer monitor screenshot, smartphone screen, website interface, printed document, book page, or text',
    subjectLabel: 'Ekran Görüntüsü / Belge / Metin'
  },
  {
    id: 'non_object',
    kind: 'non_landmark',
    visualPrompt:
      'a close-up photograph of an everyday object, electronics, clothing, tool, or product',
    subjectLabel: 'Günlük Nesne / Ürün'
  }
];

let transformersPromise = null;
let visionModelPromise = null;
let textModelPromise = null;
let promptVectorsPromise = null;
let recognizerPromise = null;
let lastEmbedding = null;
let detailModelPromise = null;
const DETAIL_MODEL_ID = 'Xenova/dinov2-small';
let cachedStaticPrompts = null;

// ---------------------------------------------------------------------------
// KONUM DOĞRULAMASI
// Her bilinen yerin koordinatı (Vikipedi / Vikiveri) ve iki yarıçap:
//   near: Fotoğrafçı "yerin üstünde / yanında" sayılır (metre)
//   view: Yapının fotoğrafı makul olarak çekilebilecek en uzak mesafe (metre)
// Konum biliniyorsa view + hata payı dışında kalan yerler aday listesinden ÇIKARILIR.
// ---------------------------------------------------------------------------
const LANDMARK_GEO = {
  ayasofya: { points: [[41.008333, 28.98]], near: 250, view: 4000 },
  sultanahmet: { points: [[41.005278, 28.976944]], near: 250, view: 4000 },
  galata: { points: [[41.025556, 28.974167]], near: 150, view: 5000 },
  kiz_kulesi: { points: [[41.021111, 29.004167]], near: 300, view: 5000 },
  topkapi: { points: [[41.013056, 28.983889]], near: 500, view: 4000 },
  dolmabahce: { points: [[41.039444, 29.001667]], near: 400, view: 3000 },
  yerebatan: { points: [[41.008056, 28.977778]], near: 120, view: 400 },
  suleymaniye: { points: [[41.016111, 28.963889]], near: 250, view: 5000 },
  rumeli_hisari: { points: [[41.084722, 29.056111]], near: 400, view: 4000 },
  bogazici_koprusu: { points: [[41.045556, 29.034028]], near: 800, view: 8000 },
  anitkabir: { points: [[39.925, 32.836944]], near: 600, view: 3000 },
  kapadokya: { points: [[38.618333, 34.867222]], near: 25000, view: 45000 },
  pamukkale: { points: [[37.923889, 29.123333]], near: 2000, view: 5000 },
  efes: { points: [[37.933333, 27.333333]], near: 1500, view: 3000 },
  sumela: { points: [[40.69, 39.658333]], near: 800, view: 4000 },
  nemrut: { points: [[37.980556, 38.740833]], near: 1500, view: 6000 },
  gobeklitepe: { points: [[37.223611, 38.921667]], near: 500, view: 1500 },
  aspendos: { points: [[36.938889, 31.172222]], near: 800, view: 2000 },
  ishakpasa: { points: [[39.520595, 44.128926]], near: 400, view: 3000 },
  bodrum_kalesi: { points: [[37.031667, 27.429444]], near: 300, view: 4000 },
  selimiye: { points: [[41.678056, 26.559444]], near: 300, view: 5000 },
  izmir_saat: { points: [[38.418889, 27.128611]], near: 150, view: 1000 },
  uzungol: { points: [[40.61929, 40.29486]], near: 1500, view: 4000 },
  salda: { points: [[37.5508, 29.6833]], near: 6000, view: 9000 },
  oludeniz: { points: [[36.56674, 29.14467]], near: 2500, view: 6000 },
  canakkale_abide: { points: [[40.050278, 26.219167]], near: 300, view: 5000 },
  // Çanakkale Kordon’daki film atı + Troya ören yerindeki ahşap at
  truva_ati: { points: [[40.152, 26.406], [39.9575, 26.238889]], near: 400, view: 1500 },
};

// Bilinen listede olmayan (Vikipedi/Gemini’den gelen) yerler için varsayılan yarıçaplar
const DEFAULT_GEO_RADIUS = { near: 300, view: 5000 };
// Bundan kötü doğruluktaki konum (ör. yalnızca IP tabanlı) hiç kullanılmaz
const MAX_USABLE_ACCURACY_M = 50000;
// EXIF’te hata payı yazmıyorsa varsayılan
const DEFAULT_EXIF_ACCURACY_M = 50;

export function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function formatDistance(m) {
  if (!Number.isFinite(m)) return '';
  if (m < 1000) return `${Math.round(m)} m`;
  if (m < 10000) return `${(m / 1000).toFixed(1).replace('.', ',')} km`;
  return `${Math.round(m / 1000)} km`;
}

// Hata payı toleransı: bildirilen doğruluk ~%68 güvenle verilir; 2 katı ~%95’i kapsar.
function toleranceFor(fix) {
  return Math.max(50, (fix?.accuracy || 0) * 2);
}

function isUsableFix(fix) {
  return Boolean(
    fix &&
      Number.isFinite(fix.lat) &&
      Number.isFinite(fix.lon) &&
      (!Number.isFinite(fix.accuracy) || fix.accuracy <= MAX_USABLE_ACCURACY_M)
  );
}

/**
 * Bir yerin konuma göre durumu:
 *  'near'    → fotoğraf yerin hemen yanında çekilmiş
 *  'visible' → yer, fotoğrafın çekildiği noktadan görülebilir mesafede
 *  'far'     → hata payı hesaba katılsa bile imkânsız uzaklıkta
 */
export function classifyDistance(distanceM, geo, fix) {
  const g = geo || DEFAULT_GEO_RADIUS;
  const tol = toleranceFor(fix);
  // "Yanında çekilmiş" demek için konumun da yeterince hassas olması gerekir
  const preciseEnough = !Number.isFinite(fix?.accuracy) || fix.accuracy <= Math.max(200, g.near);
  if (preciseEnough && distanceM <= g.near + tol) return 'near';
  if (distanceM <= g.view + tol) return 'visible';
  return 'far';
}

function landmarkDistance(id, fix) {
  const geo = LANDMARK_GEO[id];
  if (!geo || !isUsableFix(fix)) return null;
  const distance = Math.min(...geo.points.map(([la, lo]) => haversineMeters(fix.lat, fix.lon, la, lo)));
  return { distance, status: classifyDistance(distance, geo, fix), geo };
}

export function getGeoForTitle(title) {
  const known = findKnownLandmarkByName(title);
  return known ? LANDMARK_GEO[known.id] || null : null;
}

/**
 * Bir yer adının (koordinat bilinen/bilinmeyen) fotoğraf konumuyla uyumunu ölçer.
 * placeCoords: {lat, lon} (Vikipedi’den) — bilinen yerlerde LANDMARK_GEO önceliklidir.
 */
export function checkPlaceAgainstFix(title, placeCoords, fix) {
  if (!isUsableFix(fix)) return null;
  const known = title ? findKnownLandmarkByName(title) : null;
  if (known && LANDMARK_GEO[known.id]) {
    return landmarkDistance(known.id, fix);
  }
  if (placeCoords && Number.isFinite(placeCoords.lat) && Number.isFinite(placeCoords.lon)) {
    const distance = haversineMeters(fix.lat, fix.lon, placeCoords.lat, placeCoords.lon);
    return { distance, status: classifyDistance(distance, DEFAULT_GEO_RADIUS, fix), geo: DEFAULT_GEO_RADIUS };
  }
  return null;
}

function describeFixSource(fix) {
  if (!fix) return '';
  return fix.source === 'exif' ? 'fotoğrafın GPS etiketi' : 'telefonun canlı konumu';
}

function accuracyText(fix) {
  return Number.isFinite(fix?.accuracy) ? `, hata payı ±${formatDistance(fix.accuracy)}` : '';
}

/**
 * Sonuç ekranında gösterilecek konum kontrolü özeti.
 */
function buildLocationCheck(fix, unavailableReason, placeTitle, check) {
  if (!isUsableFix(fix)) {
    return {
      status: 'unverified',
      source: null,
      text: `📍 Konum doğrulaması yapılamadı: ${unavailableReason || 'konum bilgisi yok'}. Sonuç yalnızca görsel analize dayanıyor.`
    };
  }
  const base = { source: fix.source, accuracyM: Number.isFinite(fix.accuracy) ? Math.round(fix.accuracy) : null };
  if (!placeTitle) {
    return {
      ...base,
      status: 'location_only',
      text: `📍 Konum alındı (${describeFixSource(fix)}${accuracyText(fix)}); bu konuma uyan bilinen bir yer görsel olarak doğrulanamadı.`
    };
  }
  if (!check) {
    return {
      ...base,
      status: 'no_place_coords',
      text: `📍 Konum alındı (${describeFixSource(fix)}${accuracyText(fix)}) ancak "${placeTitle}" için koordinat bulunamadığından mesafe kontrolü yapılamadı.`
    };
  }
  const distText = formatDistance(check.distance);
  if (check.status === 'near') {
    return {
      ...base,
      status: 'verified',
      distanceM: Math.round(check.distance),
      text: `📍 Konum doğrulandı: fotoğraf "${placeTitle}" konumuna ${distText} mesafede çekilmiş (${describeFixSource(fix)}${accuracyText(fix)}).`
    };
  }
  if (check.status === 'visible') {
    return {
      ...base,
      status: 'plausible',
      distanceM: Math.round(check.distance),
      text: `📍 Konumla uyumlu: "${placeTitle}" fotoğrafın çekildiği yerden ${distText} uzakta, bu mesafeden görülebilir (${describeFixSource(fix)}${accuracyText(fix)}).`
    };
  }
  return {
    ...base,
    status: 'conflict',
    distanceM: Math.round(check.distance),
    text: `⚠️ Konum uyuşmuyor: "${placeTitle}" fotoğrafın çekildiği yerden ${distText} uzakta (${describeFixSource(fix)}${accuracyText(fix)}).`
  };
}

export function getGeminiApiKey() {
  try {
    return (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

export function setGeminiApiKey(key) {
  try {
    const clean = (key || '').trim();
    if (clean) {
      localStorage.setItem(GEMINI_KEY_STORAGE, clean);
    } else {
      localStorage.removeItem(GEMINI_KEY_STORAGE);
    }
  } catch {
    // ignore storage errors
  }
}

function l2Normalize(vec) {
  let sum = 0;
  for (let i = 0; i < vec.length; i += 1) {
    sum += vec[i] * vec[i];
  }
  const norm = Math.sqrt(sum) || 1;
  const out = new Float32Array(vec.length);
  for (let i = 0; i < vec.length; i += 1) {
    out[i] = vec[i] / norm;
  }
  return out;
}

function cosineDot(a, b) {
  let sum = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    sum += a[i] * b[i];
  }
  return sum;
}

function softmaxScaled(scores, scale = 55) {
  const max = Math.max(...scores);
  const exps = scores.map((s) => Math.exp((s - max) * scale));
  const total = exps.reduce((acc, v) => acc + v, 0) || 1;
  return exps.map((e) => e / total);
}

function loadImageElement(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Görsel yüklenemedi.'));
    img.src = dataUrl;
  });
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function takeSentences(text, count) {
  if (!text) return '';
  const sentences = splitSentences(text);
  return sentences.slice(0, count).join(' ');
}

function turkishLower(text) {
  return String(text || '').toLocaleLowerCase('tr-TR');
}

function decodeHtmlEntities(text) {
  const raw = String(text || '');
  if (!raw) return '';
  try {
    const doc = new DOMParser().parseFromString(raw, 'text/html');
    return doc.documentElement.textContent || raw;
  } catch {
    return raw;
  }
}

const inTurkeyBox = (lat, lon) => lat > 35.8 && lat < 42.2 && lon > 25.6 && lon < 44.9;

/** Vikipedi'de arar; yalnızca Türkiye'deki yerleri döndürür. */
export async function searchWikipediaPlaces(query) {
  const clean = (query || '').trim();
  if (!clean) return [];
  const url =
    `https://tr.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(clean)}` +
    '&gsrlimit=12&prop=extracts|coordinates&exintro=1&explaintext=1&exchars=300&exlimit=max&colimit=max&format=json&origin=*';
  const [data, provinces] = await Promise.all([
    fetchWithTimeout(url, {}, 5500),
    listProvinces().catch(() => [])
  ]);
  const words = ['turkiye', ...provinces.map(foldText)];
  return Object.values(data?.query?.pages || {})
    .sort((a, b) => a.index - b.index)
    .filter((page) => {
      const text = ` ${foldText(`${page.title} ${page.extract || ''}`)} `;
      const mentions = words.some((w) => text.includes(` ${w}`));
      const c = page.coordinates?.[0];
      return c ? inTurkeyBox(c.lat, c.lon) && mentions : mentions;
    })
    .slice(0, 6)
    .map((page) => ({ title: page.title, snippet: stripUrlsAndClean(page.extract || '').slice(0, 180) }));
}

const IGNORED_WIKI_SECTIONS = new Set([
  'kaynakça',
  'kaynaklar',
  'ayrıca bakınız',
  'dış bağlantılar',
  'notlar',
  'dipnotlar',
  'galeri',
  'bibliyografya',
  'ek okuma'
]);

function stripUrlsAndClean(text) {
  return String(text || '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/www\.\S+/gi, '')
    .replace(/\(\s*\)/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function truncateAtBoundary(text, maxChars) {
  const clean = String(text || '').trim();
  if (clean.length <= maxChars) return clean;
  const slice = clean.slice(0, maxChars);
  const lastPeriod = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('.\n'),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? ')
  );
  if (lastPeriod > maxChars * 0.45) {
    return slice.slice(0, lastPeriod + 1).trim();
  }
  const lastSpace = slice.lastIndexOf(' ');
  return (lastSpace > 0 ? slice.slice(0, lastSpace) : slice).trim();
}

function parseWikipediaSections(rawExtract) {
  const cleaned = stripUrlsAndClean(rawExtract);
  const lines = cleaned.split('\n');
  const leadLines = [];
  const sections = [];
  let currentSection = null;

  for (const line of lines) {
    const headingMatch = line.match(/^(=+)\s*(.+?)\s*\1$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const title = headingMatch[2].trim();
      if (IGNORED_WIKI_SECTIONS.has(turkishLower(title))) {
        currentSection = { skip: true, title, level, lines: [] };
        continue;
      }
      if (currentSection && currentSection.skip && level > currentSection.level) {
        continue;
      }
      currentSection = { skip: false, title, level, lines: [] };
      sections.push(currentSection);
    } else if (currentSection) {
      if (!currentSection.skip) {
        currentSection.lines.push(line);
      }
    } else {
      leadLines.push(line);
    }
  }

  const leadText = leadLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const bodySections = sections
    .filter((s) => !s.skip)
    .map((s) => ({
      title: s.title,
      level: s.level,
      body: s.lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()
    }))
    .filter((s) => s.body.length > 20);

  return { leadText, bodySections };
}

export async function fetchWikipediaSummary(title) {
  if (!title) return null;
  const summaryUrl = `https://tr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  const fullUrl =
    `https://tr.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=wiki` +
    `&redirects=1&titles=${encodeURIComponent(title)}&format=json&origin=*`;

  const [summaryData, fullData] = await Promise.all([
    fetchWithTimeout(summaryUrl, {}, 5500),
    fetchWithTimeout(fullUrl, {}, 7000)
  ]);

  if (summaryData?.type === 'disambiguation') {
    return null;
  }

  let fullExtract = '';
  let resolvedTitle = summaryData?.title || title;
  const pages = fullData?.query?.pages;
  if (pages) {
    const firstPage = Object.values(pages)[0];
    if (firstPage && !firstPage.missing && firstPage.extract) {
      fullExtract = firstPage.extract;
      if (firstPage.title) resolvedTitle = firstPage.title;
    }
  }

  const fallbackExtract = summaryData?.extract || '';
  if (!fullExtract && !fallbackExtract) {
    return null;
  }

  const parsed = parseWikipediaSections(fullExtract || fallbackExtract);
  return {
    title: resolvedTitle,
    description: stripUrlsAndClean(summaryData?.description || ''),
    extract: stripUrlsAndClean(fallbackExtract || parsed.leadText),
    leadText: parsed.leadText || stripUrlsAndClean(fallbackExtract),
    sections: parsed.bodySections,
    thumbnail: summaryData?.thumbnail?.source || '',
    coordinates:
      summaryData?.coordinates && Number.isFinite(summaryData.coordinates.lat)
        ? { lat: summaryData.coordinates.lat, lon: summaryData.coordinates.lon }
        : null
  };
}

// Yalnızca tam ad eşleşir: "Galata Köprüsü" Galata Kulesi, "Bursa Saat Kulesi" İzmir Saat Kulesi sayılmamalı
function findKnownLandmarkByName(name) {
  const key = foldText(name);
  return KNOWN_LANDMARKS.find((item) =>
    [item.placeName, item.wikiTitle, ...item.keywords].some((n) => foldText(n) === key)
  );
}

const ENOUGH_EXTRA_CHARS = 450;

function composeExtraBlocks(known, sections, shownTexts) {
  const blocks = [
    ...(known ? getExtraFactBlocks(known.id) : []),
    ...sections.map((sec) => ({ title: sec.title, body: sec.body }))
  ];
  return removeRepeated(blocks, shownTexts.filter(Boolean));
}

function buildExtrasPrompt(placeName, shownTexts) {
  return [
    `${JSON.stringify(placeName)} adlı yer için bir gezi uygulamasının "Daha Detaylı Anlat" bölümünü Türkçe yaz.`,
    'Kullanıcı aşağıdaki metni zaten okudu. Oradaki hiçbir bilgiyi, başka sözcüklerle bile tekrar etme:',
    '<okunan>', shownTexts.filter(Boolean).join('\n'), '</okunan>',
    'Farklı konular seç: az bilinen olaylar, yapım tekniği veya oluşumu, efsaneler, geçirdiği değişimler, gözden kaçan ayrıntılar.',
    'Yalnızca emin olduğun bilgileri yaz; emin olmadığın tarih, sayı veya ismi yazma. Efsaneyi efsane diye belirt. Bağlantı ekleme.',
    'Sade bir dil kullan. En fazla 5 bölüm, her bölüm 2-4 cümle olsun. Bu yeri tanımıyorsan boş dizi ver.',
    'SADECE JSON dizisi ver: [{"title": "Kısa başlık", "body": "..."}]'
  ].join('\n');
}

function normalizeExtraSections(raw) {
  return (Array.isArray(raw) ? raw : [])
    .filter((sec) => typeof sec?.title === 'string' && typeof sec?.body === 'string')
    .map((sec) => ({ title: sec.title.trim(), body: stripUrlsAndClean(sec.body) }))
    .filter((sec) => sec.title && sec.body.length > 20)
    .slice(0, 5);
}

async function askGeminiForExtras(placeName, shownTexts) {
  const apiKey = getGeminiApiKey();
  if (!apiKey) return [];
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const resp = await fetchWithTimeout(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildExtrasPrompt(placeName, shownTexts) }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }
      })
    },
    18000
  );
  try {
    return normalizeExtraSections(JSON.parse(resp?.candidates?.[0]?.content?.parts?.[0]?.text || '[]'));
  } catch {
    return [];
  }
}

async function fetchNearbyPlaces(place) {
  const { lat, lon } = place.placeCoords || {};
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [];
  const data = await fetchWithTimeout(
    `https://tr.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${lat}|${lon}` +
      '&gsradius=3000&gslimit=8&format=json&origin=*',
    {},
    4500
  );
  const own = turkishLower(place.placeName);
  const names = (data?.query?.geosearch || [])
    .filter((g) => g.title && g.dist > 30 && turkishLower(g.title) !== own)
    .slice(0, 5)
    .map((g) => `${g.title} (${formatDistance(g.dist)})`);
  return names.length ? [{ title: 'Yakınında neler var?', body: `${names.join(', ')}.` }] : [];
}

const textLength = (blocks) => blocks.reduce((sum, b) => sum + b.body.length, 0);

export function textToBlocks(text) {
  return String(text || '')
    .split(/\n{2,}/)
    .map((part) => {
      const [title, ...rest] = part.split('\n');
      return rest.length ? { title, body: rest.join('\n') } : { title: '', body: part };
    })
    .filter((b) => b.body.trim());
}

export function needsExtraDetails(place) {
  return Boolean(place) && !place.isUncertain && !place.notLandmark && place.extrasVersion !== EXTRAS_VERSION;
}

// Kaydın özet/tarihçe metnine dokunmadan yalnızca ek bilgi bölümünü hazırlar
export async function buildExtraDetails(place) {
  const known = findKnownLandmarkByName(place.placeName);
  const shown = [place.summary, place.shortSummary, place.historyText, place.visitTip, place.funFact];
  const wiki = await fetchWikipediaSummary(known?.wikiTitle || place.placeName);
  let blocks = composeExtraBlocks(known, wiki?.sections || [], shown);
  if (textLength(blocks) < ENOUGH_EXTRA_CHARS) {
    const aiBlocks = removeRepeated(
      await askGeminiForExtras(place.placeName, [...shown, blocksToText(blocks)]),
      [...shown, ...blocks.map((b) => b.body)].filter(Boolean)
    );
    if (aiBlocks.length) {
      blocks = [
        ...blocks,
        ...aiBlocks,
        { title: 'Not', body: 'Bu bölümün bir kısmını yapay zekâ yazdı; önemli bilgileri ayrıca kontrol edin.' }
      ];
    }
  }
  const nearby = await fetchNearbyPlaces(place);
  const text = blocksToText([...blocks, ...nearby], 5400);
  return { text, complete: Boolean(wiki) || textLength(blocks) >= ENOUGH_EXTRA_CHARS };
}

export async function buildVerifiedPlaceFromTitle(title, existingPlace = {}) {
  const known = findKnownLandmarkByName(title);
  const record = await findPlaceRecord(known?.wikiTitle || title);
  const wikiTitle = known?.wikiTitle || record?.title || title;
  let wiki = await fetchWikipediaSummary(wikiTitle);
  // Sayfa eski adıyla kayıtlı olabilir
  for (const alias of wiki || !record ? [] : record.aliases.slice(0, 2)) {
    wiki = await fetchWikipediaSummary(alias);
    if (wiki) break;
  }
  // Az bilinen yerlerde aynı adlı başka bir yerin sayfası gelebilir; il metinde geçmiyorsa kullanılmaz
  if (wiki && record?.site && !foldText(`${wiki.leadText} ${wiki.extract}`).includes(foldText(record.province))) wiki = null;

  const placeName = known?.placeName || record?.title || wiki?.title || title;
  const locationLabel =
    known?.locationLabel ||
    record?.region ||
    existingPlace.gpsLabel ||
    (wiki?.description ? wiki.description : 'Doğrulanmış Konum / Kayıt');

  const lead = wiki?.leadText || wiki?.extract || '';
  const sections = wiki?.sections || [];

  const summary = lead
    ? takeSentences(lead, 2)
    : known?.shortSummary ||
      (record?.desc
        ? record.site
          ? `${record.desc} Bu yer için Vikipedi’de ayrıntılı bir sayfa bulunamadı.`
          : `${record.desc.replace(/[.…]+$/, '')}. Ayrıntılı bilgi için internet bağlantısı gerekir.`
        : `${placeName} hakkında derlenmiş rehber bilgisi.`);

  // Normal view historyText: clear intro + first history/main section (up to ~1400 chars)
  const firstSection = sections[0];
  let historyText = lead;
  if (firstSection && historyText.length < 950) {
    historyText = `${historyText}\n\n${firstSection.title}:\n${firstSection.body}`;
  }
  historyText = truncateAtBoundary(
    historyText || known?.shortSummary || (record?.desc ? record.desc : `${placeName} hakkında detaylı bilgi henüz alınamadı.`),
    1600
  );

  // "Daha Detaylı Anlat": yalnızca yukarıda yazmayan bilgiler
  const visitTip =
    known?.visitTip ||
    'Ziyaret saatleri ve giriş koşullarını gitmeden önce kontrol etmeniz, açık alanlarda rahat yürüyüş ayakkabısı tercih etmeniz önerilir.';
  const extraBlocks = composeExtraBlocks(known, sections, [
    summary, historyText, visitTip, known?.funFact, known?.shortSummary
  ]);
  const extendedDetails = blocksToText(extraBlocks);

  const highlights = [];
  if (wiki?.description) highlights.push(`Tanım: ${wiki.description}`);
  if (known?.locationLabel) highlights.push(`Konum: ${known.locationLabel}`);
  for (const sec of sections.slice(0, 3)) {
    const firstSentence = takeSentences(sec.body, 1);
    if (firstSentence && firstSentence.length <= 180) {
      highlights.push(`${sec.title}: ${firstSentence}`);
    }
  }
  if (highlights.length === 0) {
    highlights.push(`Doğrulanan yer: ${placeName}`);
  }

  const knownGeo = known ? LANDMARK_GEO[known.id] : null;
  const placeCoords = knownGeo
    ? { lat: knownGeo.points[0][0], lon: knownGeo.points[0][1] }
    : wiki?.coordinates ||
      (Number.isFinite(record?.lat) ? { lat: record.lat, lon: record.lon } : null);

  return {
    ...existingPlace,
    ...(existingPlace.isLookup ? { imageDataUrl: wiki?.thumbnail || '' } : {}),
    placeName,
    placeCoords,
    category: known?.category || 'Doğrulanmış Tarihi / Doğal Alan',
    locationLabel,
    shortSummary: takeSentences(summary, 2) || summary,
    summary,
    historyText,
    extendedDetails,
    // Yeterli ek bilgi yoksa düğmeye basıldığında buildExtraDetails() tamamlar
    extrasVersion: extendedDetails.length >= ENOUGH_EXTRA_CHARS ? EXTRAS_VERSION : 0,
    highlights: highlights.slice(0, 5),
    visitTip,
    bestTime: known?.bestTime || 'Sabah erken veya gün batımı saatleri',
    funFact:
      known?.funFact ||
      (wiki?.description
        ? `${placeName}: ${wiki.description}.`
        : `${placeName} bölge tarihi ve kültürü açısından önemli bir duraktır.`),
    confidence: 'high',
    isUncertain: false,
    notLandmark: false,
    analysisNote: wiki
      ? 'Bilgiler ansiklopedik kaynaklardan derlenerek doğrulandı.'
      : 'Bilgiler yerel rehber verisinden alındı.'
  };
}

async function lookupNearbyGpsCandidates(lat, lon, radiusM = 1000) {
  const wikiGeoUrl =
    `https://tr.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${lat}|${lon}` +
    `&gsradius=${Math.min(10000, Math.max(10, Math.round(radiusM)))}&gslimit=6&format=json&origin=*`;

  const [geoData, osmData] = await Promise.all([
    fetchWithTimeout(wikiGeoUrl, {}, 4500),
    fetchWithTimeout(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=tr`,
      {},
      4500
    )
  ]);

  const addr = osmData?.address || {};
  const locationParts = [
    addr.suburb || addr.neighbourhood || addr.town || addr.district,
    addr.city || addr.province || addr.state,
    addr.country
  ].filter(Boolean);
  const locationLabel =
    locationParts.join(', ') || `${lat.toFixed(4)}, ${lon.toFixed(4)}`;

  const candidates = [];
  const geoList = geoData?.query?.geosearch || [];
  for (const g of geoList) {
    if (g.title) {
      candidates.push({
        title: g.title,
        dist: typeof g.dist === 'number' ? Math.round(g.dist) : null,
        source: 'gps_wiki'
      });
    }
  }

  const osmPlace = addr.attraction || addr.historic || addr.tourism || osmData?.name;
  if (osmPlace && !candidates.some((c) => turkishLower(c.title) === turkishLower(osmPlace))) {
    candidates.unshift({
      title: osmPlace,
      dist: 0,
      source: 'gps_osm'
    });
  }

  return { locationLabel, candidates };
}

const EMBED_DIM = 512;
// CLIP'in kendi ölçeği (logit_scale)
const CLIP_LOGIT_SCALE = 100;
// Konum biliniyorsa yalnızca bu uzaklıktaki ünlü yerler yarışır
const FAMOUS_PLACE_RADIUS_M = 3000;
// Yer adının kesin yazılması için gereken en düşük olasılık; altında kalanlar seçenek olarak gösterilir.
// Eşikler, tanıyıcının hiç görmediği fotoğraflarla ölçülerek seçildi.
const FAMOUS_ACCEPT = { withoutLocation: 0.8, withLocation: 0.5 };
const MATCH_RULE = { prob: 0.28, overSecond: 1.2, overBaseline: 1.35, sure: 0.48 };

async function loadTransformers(onProgress) {
  if (!transformersPromise) {
    transformersPromise = (async () => {
      onProgress?.('Yapay zekâ görsel tanıma motoru hazırlanıyor...');
      const tf = await import(TRANSFORMERS_CDN);
      tf.env.allowLocalModels = false;
      tf.env.useBrowserCache = true;
      if (tf.env?.backends?.onnx?.wasm) {
        tf.env.backends.onnx.wasm.numThreads = 1;
        tf.env.backends.onnx.wasm.proxy = false;
      }
      return tf;
    })().catch((err) => {
      transformersPromise = null;
      throw err;
    });
  }
  return transformersPromise;
}

function modelOptions(onProgress) {
  const progressTracker = {};
  return {
    dtype: 'q8',
    device: 'wasm',
    progress_callback: (info) => {
      if (!info || !onProgress) return;
      if (info.status === 'progress' && typeof info.progress === 'number') {
        progressTracker[info.file || 'model'] = info.progress;
        const vals = Object.values(progressTracker);
        const avg = Math.round(vals.reduce((x, y) => x + y, 0) / Math.max(1, vals.length));
        onProgress(`Yapay zekâ görsel modeli indiriliyor (ilk kullanımda %${avg})...`);
      }
    }
  };
}

async function loadVisionModel(onProgress) {
  if (!visionModelPromise) {
    visionModelPromise = (async () => {
      const tf = await loadTransformers(onProgress);
      const [processor, model] = await Promise.all([
        tf.AutoProcessor.from_pretrained(CLIP_MODEL_ID),
        tf.CLIPVisionModelWithProjection.from_pretrained(CLIP_MODEL_ID, modelOptions(onProgress))
      ]);
      return { tf, processor, model };
    })().catch((err) => {
      visionModelPromise = null;
      throw new Error(`Model yükleme hatası: ${err?.message || err}`);
    });
  }
  return visionModelPromise;
}

async function loadDetailModel(onProgress) {
  if (!detailModelPromise) {
    detailModelPromise = (async () => {
      const tf = await loadTransformers(onProgress);
      const [processor, model] = await Promise.all([
        tf.AutoProcessor.from_pretrained(DETAIL_MODEL_ID),
        tf.AutoModel.from_pretrained(DETAIL_MODEL_ID, modelOptions(onProgress))
      ]);
      return { processor, model };
    })().catch((err) => {
      detailModelPromise = null;
      throw err;
    });
  }
  return detailModelPromise;
}

// Metin modeli yalnızca listede olmayan, konuma yakın Vikipedi kayıtları için gerekir
async function loadTextModel(onProgress) {
  if (!textModelPromise) {
    textModelPromise = (async () => {
      const tf = await loadTransformers(onProgress);
      const [tokenizer, model] = await Promise.all([
        tf.AutoTokenizer.from_pretrained(CLIP_MODEL_ID),
        tf.CLIPTextModelWithProjection.from_pretrained(CLIP_MODEL_ID, modelOptions(onProgress))
      ]);
      return { tokenizer, model };
    })().catch((err) => {
      textModelPromise = null;
      throw err;
    });
  }
  return textModelPromise;
}

async function fetchVectors(name) {
  const res = await fetch(new URL(`../data/${name}`, import.meta.url));
  if (!res.ok) throw new Error(`${name} ${res.status}`);
  return new Int8Array(await res.arrayBuffer());
}

function loadPromptVectors() {
  if (!promptVectorsPromise) {
    promptVectorsPromise = Promise.all([
      fetchVectors('prompts.bin'),
      fetch(new URL('../data/prompts.json', import.meta.url)).then((r) => r.json())
    ])
      .then(([vectors, ids]) => ({ vectors, order: new Map(ids.map((id, i) => [id, i])) }))
      .catch((err) => {
        promptVectorsPromise = null;
        throw err;
      });
  }
  return promptVectorsPromise;
}

// Türkiye'deki ünlü yerlerin gerçek fotoğraflarıyla eğitilmiş tanıyıcı (data/tanima.*)
function loadRecognizer() {
  if (!recognizerPromise) {
    recognizerPromise = Promise.all([
      fetchVectors('tanima.bin?v=2'),
      fetch(new URL('../data/tanima.json?v=2', import.meta.url)).then((r) => r.json()),
      loadPlaces()
    ])
      .then(([weights, info, { byName }]) => ({
        weights,
        info,
        records: info.classes.map((title) => byName.get(foldText(title)) || { title, names: [foldText(title)], province: '' })
      }))
      .catch((err) => {
        recognizerPromise = null;
        throw err;
      });
  }
  return recognizerPromise;
}

/**
 * Her ünlü yer için olasılık. Son sınıf "listede olmayan yer"dir; böylece
 * tanınmayan bir yapıya en benzeyen yerin adı zorla verilmez.
 * allow verilirse yalnızca o koşula uyan yerler yarışır (konum veya il biliniyorsa).
 */
async function recognizeFamousPlace(imageVec, detailVec, allow = null) {
  const { weights, info, records } = await loadRecognizer();
  const vecs = [imageVec, detailVec];
  const scores = [];
  for (let c = 0; c <= records.length; c += 1) {
    const extra = c < records.length ? allow?.(records[c]) : undefined;
    if (c < records.length && allow && extra === false) continue;
    let offset = 0;
    const byModel = info.parts.map((part, m) => {
      const vec = vecs[m];
      let dot = 0;
      if (vec) for (let i = 0; i < part.dim; i += 1) dot += vec[i] * weights[offset + c * part.dim + i];
      offset += (records.length + 1) * part.dim;
      return vec ? dot * part.scale[c] + part.bias[c] : 0;
    });
    scores.push({
      record: records[c] || null,
      dist: Number.isFinite(extra) ? extra : null,
      byModel,
      logit: detailVec ? 0.7 * (byModel[0] + byModel[1]) : byModel[0]
    });
  }
  // Ad yazmak için iki modelin de aynı yeri birinci sıraya koyması gerekir
  const bestOf = (m) => scores.reduce((x, y) => (y.byModel[m] > x.byModel[m] ? y : x));
  const agreed = !detailVec || bestOf(0) === bestOf(1);
  const probs = softmaxScaled(scores.map((x) => x.logit), 1);
  return scores
    .map((x, i) => ({ ...x, prob: probs[i], agreed }))
    .filter((x) => x.record)
    .sort((x, y) => y.prob - x.prob);
}

// Vektörler int8 olarak saklanır; burada kosinüs benzerliği hesaplanır
export function cosineInt8(query, vectors, row) {
  let dot = 0;
  let norm = 0;
  const off = row * EMBED_DIM;
  for (let i = 0; i < EMBED_DIM; i += 1) {
    const v = vectors[off + i];
    dot += query[i] * v;
    norm += v * v;
  }
  return dot / (Math.sqrt(norm) || 1);
}

/**
 * Ekran görüntülerindeki düz siyah/beyaz kenarları atar. Kenarlar kalırsa
 * görüntünün çoğu boş görünür ve yer tanınmaz.
 */
export function findContentBox(data, width, height) {
  const isFlat = (get, n) => {
    let min = 255;
    let max = 0;
    for (let i = 0; i < n; i += 1) {
      const v = get(i);
      if (v < min) min = v;
      if (v > max) max = v;
    }
    return max - min <= 14 && (max <= 24 || min >= 236);
  };
  const lum = (x, y) => {
    const o = (y * width + x) * 4;
    return (data[o] * 3 + data[o + 1] * 6 + data[o + 2]) / 10;
  };
  // Durum çubuğu gibi ince şeritler yüzünden tek satıra değil, en uzun dolu bloğa bakılır
  const longestRun = (flags) => {
    const gap = Math.max(1, Math.round(flags.length * 0.02));
    let best = [0, flags.length - 1];
    let bestLen = 0;
    let start = -1;
    let last = -1;
    for (let i = 0; i <= flags.length; i += 1) {
      if (i < flags.length && !flags[i]) {
        if (start < 0) start = i;
        last = i;
      } else if (start >= 0 && (i === flags.length || i - last > gap)) {
        if (last - start + 1 > bestLen) {
          bestLen = last - start + 1;
          best = [start, last];
        }
        start = -1;
      }
    }
    return best;
  };
  const rows = Array.from({ length: height }, (_, y) => isFlat((x) => lum(x, y), width));
  const [top, bottom] = longestRun(rows);
  const cols = Array.from({ length: width }, (_, x) => isFlat((i) => lum(x, top + i), bottom - top + 1));
  const [left, right] = longestRun(cols);
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

async function prepareForModel(dataUrl) {
  try {
    const img = await loadImageElement(dataUrl);
    const scale = Math.min(1, 320 / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const box = findContentBox(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
    const kept = (box.width * box.height) / (canvas.width * canvas.height);
    const full = kept > 0.93 || box.width < 24 || box.height < 24;
    const sx = full ? 0 : box.left / scale;
    const sy = full ? 0 : box.top / scale;
    const sw = full ? img.width : Math.min(img.width - sx, box.width / scale);
    const sh = full ? img.height : Math.min(img.height - sy, box.height / scale);
    // Küçültme burada yüksek kaliteyle yapılır; model kütüphanesinin tarayıcıdaki
    // kaba küçültmesi ince ayrıntıları bozup tanımayı zayıflatıyor.
    const shrink = Math.min(1, 256 / Math.min(sw, sh));
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(sw * shrink));
    out.height = Math.max(1, Math.round(sh * shrink));
    const outCtx = out.getContext('2d');
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';
    outCtx.drawImage(img, sx, sy, sw, sh, 0, 0, out.width, out.height);
    return out.toDataURL('image/png');
  } catch {
    return dataUrl;
  }
}

/** Biçim ve doku ayrıntılarını yakalayan ikinci model: genel vektör + bölgelerin ortalaması. */
async function embedDetails(image, onProgress) {
  const { processor, model } = await loadDetailModel(onProgress);
  const { last_hidden_state: hidden } = await model(await processor(image));
  const [, tokens, dim] = hidden.dims;
  const mean = new Float32Array(dim);
  for (let t = 1; t < tokens; t += 1) for (let i = 0; i < dim; i += 1) mean[i] += hidden.data[t * dim + i];
  return [...l2Normalize(hidden.data.slice(0, dim)), ...l2Normalize(mean)];
}

async function embedImage(dataUrl, onProgress) {
  const { tf, processor, model } = await loadVisionModel(onProgress);
  onProgress?.('Fotoğraf içeriği yapay zekâ ile inceleniyor...');
  const image = await tf.RawImage.read(await prepareForModel(dataUrl));
  const { image_embeds: embeds } = await model(await processor(image));
  const detailVec = await embedDetails(image, onProgress).catch((err) => {
    console.warn('İkinci görsel model kullanılamadı:', err);
    return null;
  });
  lastEmbedding = { dataUrl, vec: l2Normalize(embeds.data), detailVec };
  return lastEmbedding;
}

/** Kullanıcı fotoğrafın ilini seçtiğinde yalnızca o ildeki ünlü yerleri sıralar. */
export async function suggestPlacesInProvince(dataUrl, province, onProgress = null) {
  const { vec, detailVec } = lastEmbedding?.dataUrl === dataUrl ? lastEmbedding : await embedImage(dataUrl, onProgress);
  const ranked = await recognizeFamousPlace(vec, detailVec, (rec) => rec.province === province);
  return ranked.slice(0, 6).map((c) => ({ title: c.record.title, label: c.record.title, dist: null }));
}

function staticPrompts() {
  if (!cachedStaticPrompts) {
    cachedStaticPrompts = [
      ...KNOWN_LANDMARKS.map((l) => ({ id: l.id, kind: 'landmark', title: l.placeName, wikiTitle: l.wikiTitle, meta: l })),
      ...GENERIC_SCENE_LABELS.map((g) => ({ id: g.id, kind: 'generic', title: g.title, meta: g })),
      ...NON_LANDMARK_LABELS.map((n) => ({ id: n.id, kind: 'non_landmark', title: n.subjectLabel, meta: n }))
    ];
  }
  return cachedStaticPrompts;
}

async function classifyImageWithClip(imageVec, extraCandidates = [], onProgress = null, excludeIds = null) {
  const { vectors, order } = await loadPromptVectors();
  // Konuma göre imkânsız uzaklıktaki yerler hiç aday yapılmaz
  const items = staticPrompts()
    .filter((item) => !excludeIds?.has(item.id))
    .map((item) => ({ ...item, sim: cosineInt8(imageVec, vectors, order.get(item.id)) }));

  const cleanExtra = extraCandidates.filter(
    (c) => !items.some((item) => [item.title, item.wikiTitle].some((t) => t && foldText(t) === foldText(c.title)))
  );
  if (cleanExtra.length > 0) {
    try {
      const { tokenizer, model } = await loadTextModel(onProgress);
      const texts = cleanExtra.map((c) =>
        `a photograph of ${c.title}, a landmark, historic building, or natural attraction`
      );
      const { text_embeds: embeds } = await model(tokenizer(texts, { padding: true, truncation: true }));
      cleanExtra.forEach((c, idx) => {
        const vec = l2Normalize(embeds.data.slice(idx * EMBED_DIM, (idx + 1) * EMBED_DIM));
        items.push({
          id: `extra_${idx}`,
          kind: 'extra_candidate',
          title: c.title,
          wikiTitle: c.title,
          dist: c.dist ?? null,
          source: c.source || 'gps',
          meta: c,
          sim: cosineDot(imageVec, vec)
        });
      });
    } catch (err) {
      console.warn('Yakındaki yerlerin metin karşılaştırması yapılamadı:', err);
    }
  }

  const probs = softmaxScaled(items.map((i) => i.sim), CLIP_LOGIT_SCALE);
  return items.map((item, i) => ({ ...item, prob: probs[i] })).sort((a, b) => b.prob - a.prob);
}

// Vikipedi'nin yakındaki kayıtlarına veri tabanındaki yakın yerleri ekler
async function addNearbyDatabasePlaces(candidates, fix, radiusM) {
  try {
    const { places } = await loadPlaces();
    const have = new Set(candidates.map((c) => foldText(c.title)));
    const near = places
      .filter((p) => Number.isFinite(p.lat) && !have.has(p.names[0]))
      .map((p) => ({ title: p.title, dist: Math.round(haversineMeters(fix.lat, fix.lon, p.lat, p.lon)), source: 'veritabani' }))
      .filter((c) => c.dist <= radiusM)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 6);
    return [...candidates, ...near];
  } catch {
    return candidates;
  }
}

async function analyzeWithGeminiVision(dataUrl, apiKey, gps, onProgress) {
  onProgress?.('Gemini Vision ile fotoğraf inceleniyor...');
  const base64Match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!base64Match) return null;

  const mimeType = base64Match[1];
  const base64Data = base64Match[2];
  const gpsHint = gps
    ? `Fotoğrafın çekildiği konum: ${gps.lat.toFixed(5)}, ${gps.lon.toFixed(5)}` +
      (Number.isFinite(gps.accuracy) ? ` (hata payı yaklaşık ±${Math.round(gps.accuracy)} m)` : '') +
      '. Bu konumdan görülemeyecek kadar uzak bir yer ASLA önerme; emin değilsen confidence="low" ver.'
    : 'Fotoğrafın çekildiği konum bilinmiyor.';

  const prompt = [
    'Sen dürüst ve doğruluk odaklı bir tarihi ve doğal güzellik rehberisin.',
    gpsHint,
    'Verilen fotoğrafı dikkatle incele ve SADECE geçerli JSON formatında yanıt ver.',
    'KESİN KURALLAR:',
    '1. Eğer fotoğrafta insan/özçekim, ev/ofis odası, yemek, araç, evcil hayvan, ekran görüntüsü/belge veya sıradan bir eşya varsa isLandmarkOrNature=false yap ve ASLA tarihi yer uydurma.',
    '2. Eğer tarihi yapı veya doğa manzarası görüyorsan ama hangi yer/şehir olduğundan %100 emin değilsen confidence="low" ver, uydurma yer adı veya uydurma tarihçe YAZMA.',
    '3. Sadece gerçekten görselden tanıdığın yerde confidence="high" veya "medium" ver.',
    'JSON şeması:',
    '{',
    '  "isLandmarkOrNature": boolean,',
    '  "confidence": "high" | "medium" | "low",',
    '  "detectedSubject": "Fotoğrafta gerçekte ne göründüğünün kısa Türkçe açıklaması",',
    '  "placeName": "Emin olunan yer adı (emin değilsen boş bırak)",',
    '  "wikiTitle": "Türkçe Vikipedi başlığı (varsa, yoksa boş bırak)",',
    '  "locationLabel": "Şehir/Bölge (emin değilsen boş bırak)",',
    '  "category": "Kısa kategori",',
    '  "summary": "Emin olunan kısa bilgi veya dürüst durum özeti",',
    '  "visitTip": "Varsa pratik ziyaret ipucu"',
    '}'
  ].join('\n');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const resp = await fetchWithTimeout(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64Data } }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1
        }
      })
    },
    18000
  );

  const rawText = resp?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;

  const parsed = JSON.parse(rawText);
  if (!parsed.isLandmarkOrNature) {
    return {
      placeName: 'Tarihi Yapı veya Doğal Alan Tespit Edilemedi',
      category: `Görsel Analiz • ${parsed.detectedSubject || 'Genel Görüntü'}`,
      locationLabel: gps ? `${gps.lat.toFixed(4)}, ${gps.lon.toFixed(4)}` : 'Konum uygulanabilir değil',
      shortSummary:
        parsed.summary ||
        `Bu fotoğrafta "${parsed.detectedSubject || 'tarihi yapı dışı bir görüntü'}" tespit edildi.`,
      summary:
        parsed.summary ||
        `Fotoğrafta tarihi bir yapı veya doğal güzellik yerine "${parsed.detectedSubject || 'farklı bir nesne/sahne'}" görülmektedir.`,
      historyText:
        'Yanlış bilgi vermemek adına bu fotoğraf için tahmini yer adı veya tarihçe oluşturulmadı. Eğer burası belirli bir müze veya tarihi alan içindeyse aşağıdaki arama kutusundan gerçek yer adını seçebilirsiniz.',
      extendedDetails: '',
      highlights: [`Görsel tespiti: ${parsed.detectedSubject || 'Tarihi alan dışı görüntü'}`],
      visitTip: 'Doğru yer bilgisi eklemek için aşağıdaki arama kutusunu kullanabilirsiniz.',
      bestTime: 'Belirtilmedi',
      funFact: 'Doğrulanmayan görüntülerde uydurma bilgi üretilmez.',
      confidence: 'none',
      isUncertain: true,
      notLandmark: true,
      analysisNote: `Yapay zekâ görüntüyü "${parsed.detectedSubject || 'tarihi alan dışı'}" olarak değerlendirdi; yanlış bilgi üretilmedi.`,
      candidates: []
    };
  }

  if (parsed.confidence === 'low' || !parsed.placeName) {
    return {
      placeName: `${parsed.detectedSubject || 'Görünüm'} (Kesin Yer Doğrulanamadı)`,
      category: parsed.category || 'Görsel Ön Analiz • Doğrulama Gerekli',
      locationLabel: parsed.locationLabel || (gps ? `${gps.lat.toFixed(4)}, ${gps.lon.toFixed(4)}` : 'Konum doğrulanamadı'),
      shortSummary:
        parsed.summary ||
        `Fotoğrafta ${parsed.detectedSubject || 'bir yapı/doğa manzarası'} görülüyor; ancak kesin yer adı doğrulanamadı.`,
      summary:
        parsed.summary ||
        `Fotoğraf "${parsed.detectedSubject || 'tarihi/doğal sahne'}" olarak algılandı fakat kesin konum veya yapı adı netleştirilemedi.`,
      historyText:
        'Yanlış tarihçe veya hatalı konum bilgisi vermemek için tahmini anlatım oluşturulmadı. Aşağıdaki arama kutusundan gerçek yer adını arayıp Türkçe Vikipedi üzerinden doğrulanmış bilgileri getirebilirsiniz.',
      extendedDetails: '',
      highlights: [`Görsel gözlemi: ${parsed.detectedSubject || 'Belirgin tarihi/doğal doku'}`],
      visitTip: parsed.visitTip || 'Doğru yeri doğrulamak için aşağıdaki arama kutusundan yer adını arayın.',
      bestTime: 'Yer doğrulandıktan sonra görüntülenir',
      funFact: 'Kesinleştirilmeyen yerlerde tahminî bilgi üretilmez.',
      confidence: 'low',
      isUncertain: true,
      notLandmark: false,
      analysisNote: 'Görsel tipi algılandı ancak kesin yapı/yer adı %100 doğrulanamadığı için tahminî tarihçe üretilmedi.',
      candidates: []
    };
  }

  const verified = await buildVerifiedPlaceFromTitle(parsed.wikiTitle || parsed.placeName, {
    gpsLabel: parsed.locationLabel || ''
  });
  return {
    ...verified,
    confidence: parsed.confidence,
    analysisNote: `Gemini Vision + Vikipedi doğrulaması (${parsed.confidence === 'high' ? 'Yüksek güven' : 'Orta güven'}).`,
    candidates: []
  };
}

function buildNotLandmarkResult(topNonLandmark, gpsLocationLabel) {
  return {
    placeName: 'Tarihi Yapı veya Doğal Alan Tespit Edilemedi',
    category: `Görsel Analiz • ${topNonLandmark.title}`,
    locationLabel: gpsLocationLabel || 'Tarihi alan eşleşmesi yok',
    shortSummary: `Bu fotoğraf büyük olasılıkla "${topNonLandmark.title}" içeriyor; tarihi bir yapı veya doğal güzellik tespit edilemedi.`,
    summary: `Görsel yapay zekâ bu fotoğrafı "${topNonLandmark.title}" olarak sınıflandırdı. Yanlış bilgi vermemek için otomatik tarihi/doğal yer eşleştirmesi yapılmadı.`,
    historyText:
      'Bu fotoğraf bir tarihi eser veya doğa manzarası gibi görünmediğinden tahmini tarihçe üretilmedi. Eğer fotoğraf bir müze eseri veya tarihi yapının yakın plan detayı ise, aşağıdaki "Doğru Yeri Ara ve Bilgileri Getir" alanından gerçek yer adını seçerek doğrulanmış bilgileri ekleyebilirsiniz.',
    extendedDetails: '',
    highlights: [
      `Algılanan görüntü türü: ${topNonLandmark.title}`,
      'Yanlış bilgi vermemek için otomatik yer tahmini uygulanmadı'
    ],
    visitTip: 'Tarihi bir yapı veya doğal alan fotoğrafı çektiğinizde net dış cephe/manzara açısı kullanmanız tanımayı kolaylaştırır.',
    bestTime: 'Belirtilmedi',
    funFact: 'Keşif Rehberi, emin olmadığı fotoğraflarda uydurma yer veya tarihçe bilgisi üretmez.',
    confidence: 'none',
    isUncertain: true,
    notLandmark: true,
    analysisNote: `Görüntü "${topNonLandmark.title}" olarak algılandı; yanlış yer bilgisi verilmemesi için eşleştirme durduruldu.`,
    candidates: []
  };
}

function buildUncertainGenericResult(topGeneric, candidateList, gpsLocationLabel, reasonText) {
  const hasGeneric = Boolean(topGeneric?.meta);
  const title = hasGeneric
    ? topGeneric.meta.title
    : 'Yer Doğrulanamadı (Manuel Seçim Önerilir)';
  const category = hasGeneric
    ? topGeneric.meta.category
    : 'Doğrulanamadı • Görsel Analiz Tamamlanamadı';
  const desc = hasGeneric ? topGeneric.meta.detectedDesc : '';

  return {
    placeName: title,
    category,
    locationLabel: gpsLocationLabel || 'Konum doğrulanamadı',
    shortSummary: hasGeneric
      ? `Fotoğrafta ${desc} görülüyor; ancak kesin yer adı otomatik olarak doğrulanamadı.`
      : 'Bu fotoğrafın yeri otomatik olarak doğrulanamadı; yanlış bilgi vermemek adına tahmini yer veya tarihçe üretilmedi.',
    summary: hasGeneric
      ? `Fotoğraf görsel olarak "${desc}" niteliği taşıyor. Ancak kesin yer veya anıt adı yüksek güvenle doğrulanamadığı için yanlış bilgi vermemek adına tahmini tarihçe üretilmedi.`
      : 'Fotoğrafta GPS verisi bulunmadığı veya görsel yapay zekâ tanıma işlemi tamamlanamadığı için fotoğrafın hangi yere ait olduğu belirlenemedi.',
    historyText: `${reasonText}\n\nEğer bu fotoğraf tarihi bir yapıya veya doğal güzelliğe aitse, aşağıdaki "Yanlış mı tanındı? Doğru yeri Vikipedi’den seçin" alanından yerin adını arayarak doğrulanmış bilgileri yükleyebilirsiniz.`,
    extendedDetails: '',
    highlights: [
      hasGeneric ? `Görsel ön gözlem: ${desc}` : 'Otomatik yer tahmini uygulanmadı',
      gpsLocationLabel ? `GPS bölgesi: ${gpsLocationLabel}` : 'Fotoğrafta GPS konum verisi bulunamadı'
    ],
    visitTip: 'Doğru ve güvenilir rehber bilgileri için aşağıdaki arama kutusundan yerin adını seçin.',
    bestTime: 'Yer doğrulandıktan sonra görüntülenir',
    funFact: 'Tahminî yer bilgisi yerine doğrulanmış ansiklopedi verisi tercih edilmiştir.',
    confidence: 'low',
    isUncertain: true,
    notLandmark: false,
    analysisNote: reasonText,
    candidates: candidateList
  };
}

export function getPlaceDetailContent(place, mode = 'normal') {
  const shortSummary = place.shortSummary || takeSentences(place.summary, 2);
  const shortHistory = place.historyText
    ? takeSentences(place.historyText.split('\n\n')[0], 2)
    : '';

  if (mode === 'summary') {
    return {
      summaryText: shortSummary || place.summary,
      historyText: shortHistory || place.historyText,
      extraText: '',
      highlights: (place.highlights || []).slice(0, 2)
    };
  }

  if (mode === 'detailed') {
    // Eski kayıtlardaki tekrar eden metin gösterilmez; yenisi düğmeye basılınca hazırlanır
    const extraText = place.extrasVersion === undefined ? '' : place.extendedDetails || '';
    const summaryText = String(place.summary || '');
    const history = String(place.historyText || '');
    const restOfHistory = history.startsWith(summaryText) ? history.slice(summaryText.length).trim() : history;
    const historyText = restOfHistory.length >= 80 ? restOfHistory : history;
    const shownText = [summaryText, historyText, extraText].join('\n');
    return {
      summaryText,
      historyText,
      extraText,
      highlights: (place.highlights || []).filter(
        (h) =>
          !/Kaynak:\s*Türkçe Vikipedi/i.test(h) && !shownText.includes(h.slice(h.indexOf(': ') + 2))
      )
    };
  }

  return {
    summaryText: place.summary,
    historyText: place.historyText,
    extraText: '',
    highlights: (place.highlights || []).filter((h) => !/Kaynak:\s*Türkçe Vikipedi/i.test(h))
  };
}

export async function compressImageDataUrl(rawDataUrl, maxDimension = 1280, quality = 0.85) {
  const img = await loadImageElement(rawDataUrl);
  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, width, height);
  return {
    imageDataUrl: canvas.toDataURL('image/jpeg', quality),
    img
  };
}

export async function analyzePhotoAutomatically({
  dataUrl,
  file = null,
  source = 'camera',
  deviceGps = null,
  deviceLocationReason = '',
  onProgress = null
}) {
  onProgress?.('Fotoğraf verileri ve konum etiketi okunuyor...');
  const exif = file ? await extractExifFromFile(file) : { gps: null };
  const { imageDataUrl } = await compressImageDataUrl(dataUrl);

  // ---- 0) Konumu belirle -------------------------------------------------
  // Öncelik: fotoğrafın kendi GPS etiketi (çekildiği yeri gösterir).
  // Telefonun canlı konumu YALNIZCA şu an çekilen fotoğraflarda kullanılır;
  // galeriden seçilen eski bir fotoğrafta kişinin şu anki konumu yanıltıcı olur.
  let fix = null;
  let unavailableReason = '';
  if (exif.gps) {
    fix = {
      lat: exif.gps.lat,
      lon: exif.gps.lon,
      accuracy: Number.isFinite(exif.gps.accuracy) ? exif.gps.accuracy : DEFAULT_EXIF_ACCURACY_M,
      source: 'exif'
    };
  } else if (source !== 'gallery' && deviceGps) {
    fix = {
      lat: deviceGps.lat,
      lon: deviceGps.lon,
      accuracy: Number.isFinite(deviceGps.accuracy) ? deviceGps.accuracy : 1000,
      source: 'device'
    };
  }
  if (fix && !isUsableFix(fix)) {
    unavailableReason = `alınan konum çok belirsiz (±${formatDistance(fix.accuracy)})`;
    fix = null;
  }
  if (!fix && !unavailableReason) {
    unavailableReason =
      source === 'gallery'
        ? 'galeriden seçilen fotoğrafta GPS etiketi yok (eski fotoğraflarda telefonun şu anki konumu kullanılmaz)'
        : deviceLocationReason || 'telefonun konumu alınamadı';
  }
  const effectiveGps = fix
    ? { lat: fix.lat, lon: fix.lon, accuracy: Math.round(fix.accuracy), source: fix.source }
    : null;

  // Her bilinen yerin fotoğrafa uzaklığı; imkânsız uzaklıktakiler elenir
  const geoById = new Map();
  const excludeIds = new Set();
  if (fix) {
    for (const l of KNOWN_LANDMARKS) {
      const d = landmarkDistance(l.id, fix);
      if (!d) continue;
      geoById.set(l.id, d);
      if (d.status === 'far') excludeIds.add(l.id);
    }
  }

  const finalize = (result, placeTitle = null) => {
    const check = placeTitle ? checkPlaceAgainstFix(placeTitle, result.placeCoords, fix) : null;
    let confidence = result.confidence;
    // Konumla doğrulanamayan eşleşmeler en fazla "orta güven" olarak gösterilir
    if (!fix && confidence === 'high') confidence = 'medium';
    return {
      ...result,
      confidence,
      imageDataUrl,
      source,
      gps: effectiveGps,
      locationCheck: buildLocationCheck(fix, unavailableReason, placeTitle, check)
    };
  };

  // ---- 1) İsteğe bağlı Gemini Vision (Ayarlar’da anahtar varsa) -----------
  let geminiRejectedNote = '';
  const geminiKey = getGeminiApiKey();
  if (geminiKey) {
    try {
      const geminiResult = await analyzeWithGeminiVision(imageDataUrl, geminiKey, fix, onProgress);
      if (geminiResult) {
        const named = !geminiResult.isUncertain && !geminiResult.notLandmark;
        if (!named) return finalize(geminiResult, null);
        const check = checkPlaceAgainstFix(geminiResult.placeName, geminiResult.placeCoords, fix);
        if (check && check.status === 'far') {
          // Gemini’nin önerdiği yer fiziksel olarak imkânsız uzaklıkta → reddet, yerleşik analize geç
          geminiRejectedNote = `Gemini "${geminiResult.placeName}" önerdi ancak bu yer fotoğrafın çekildiği konuma ${formatDistance(check.distance)} uzakta olduğu için reddedildi. `;
        } else {
          return finalize(
            {
              ...geminiResult,
              confidence: check?.status === 'near' ? 'high' : geminiResult.confidence
            },
            geminiResult.placeName
          );
        }
      }
    } catch {
      // Gemini isteği başarısızsa yerleşik görsel yapay zekâya geç
    }
  }

  // ---- 2) Konuma yakın Vikipedi kayıtları (ipucu olarak, körü körüne değil) --
  let gpsInfo = { locationLabel: '', candidates: [] };
  if (fix) {
    onProgress?.('GPS koordinatlarına göre yakın noktalar kontrol ediliyor...');
    const radius = Math.min(10000, Math.max(1000, Math.round(fix.accuracy * 2 + 500)));
    gpsInfo = await lookupNearbyGpsCandidates(fix.lat, fix.lon, radius);
    gpsInfo.candidates = await addNearbyDatabasePlaces(gpsInfo.candidates, fix, radius);
  }
  const preciseFix = Boolean(fix && fix.accuracy <= 150);

  // ---- 3) Tarayıcı içi görsel yapay zekâ (CLIP) --------------------------
  let ranked = null;
  let clipErrorMsg = '';
  let famous = [];
  try {
    const { vec: imageVec, detailVec } = await embedImage(imageDataUrl, onProgress);
    famous = await recognizeFamousPlace(
      imageVec,
      detailVec,
      fix
        ? (rec) => {
            if (!Number.isFinite(rec.lat)) return false;
            const d = Math.round(haversineMeters(fix.lat, fix.lon, rec.lat, rec.lon));
            return d <= FAMOUS_PLACE_RADIUS_M + toleranceFor(fix) ? d : false;
          }
        : null
    );
    ranked = await classifyImageWithClip(imageVec, gpsInfo.candidates, onProgress, excludeIds);
  } catch (err) {
    console.warn('MobileCLIP görsel analiz hatası:', err);
    clipErrorMsg = err?.message || String(err);
    ranked = null;
  }

  const distOf = (c) => {
    if (typeof c.dist === 'number') return c.dist;
    const g = geoById.get(c.id);
    return g ? Math.round(g.distance) : null;
  };

  if (ranked && ranked.length > 0) {
    const topOverall = ranked[0];
    const topNonLandmark = ranked.find((r) => r.kind === 'non_landmark');
    const topGeneric = ranked.find((r) => r.kind === 'generic');
    const landmarksAndExtras = ranked.filter(
      (r) => r.kind === 'landmark' || r.kind === 'extra_candidate'
    );
    const topSpecific = landmarksAndExtras[0];
    const secondSpecific = landmarksAndExtras[1];

    const nonLandmarkSum = ranked
      .filter((r) => r.kind === 'non_landmark')
      .reduce((acc, r) => acc + r.prob, 0);

    const topFamous = famous[0];
    const famousSure =
      topFamous?.agreed && topFamous.prob >= (fix ? FAMOUS_ACCEPT.withLocation : FAMOUS_ACCEPT.withoutLocation);

    // A) Tarihi/doğal olmayan fotoğrafları reddet
    if (
      (!famousSure && topOverall.kind === 'non_landmark') ||
      nonLandmarkSum >= (famousSure ? 0.9 : 0.48) ||
      (!famousSure && topNonLandmark &&
        topNonLandmark.prob >= (topSpecific?.prob ?? 0) * 0.9 &&
        topNonLandmark.prob >= (topGeneric?.prob ?? 0))
    ) {
      return finalize(buildNotLandmarkResult(topNonLandmark || topOverall, gpsInfo.locationLabel), null);
    }

    // Kullanıcının değiştirebileceği aday çipleri (konum uyumlu olanlar)
    const famousChips = famous
      .filter((c, i) => (fix ? c.prob >= 0.05 : i < 5))
      .slice(0, 5)
      .map((c) => ({ title: c.record.title, label: c.record.title, dist: c.dist }));
    const nearbyChips = (fix ? landmarksAndExtras : [])
      .slice(0, 5)
      .filter((c) => c.prob >= 0.04)
      .map((c) => ({
        title: c.wikiTitle || c.title,
        label: c.title,
        dist: distOf(c)
      }))
      .filter((c) => !famousChips.some((f) => foldText(f.title) === foldText(c.title)));
    const candidateChips = [...famousChips, ...nearbyChips].slice(0, 6);

    const notePrefix = geminiRejectedNote;

    // A2) Gerçek fotoğraflarla öğretilmiş ünlü yerler
    if (famousSure) {
      onProgress?.('Vikipedi üzerinden yer bilgileri doğrulanıyor...');
      const verified = await buildVerifiedPlaceFromTitle(topFamous.record.title, { gpsLabel: gpsInfo.locationLabel });
      return finalize(
        {
          ...verified,
          confidence: topFamous.prob >= 0.9 ? 'high' : 'medium',
          analysisNote:
            `${notePrefix}Fotoğraf, bu yerin bilinen fotoğraflarıyla eşleşti (%${Math.min(99, Math.round(topFamous.prob * 100))}).` +
            (fix ? ' Konumla da uyumlu.' : ' Konum bilgisi olmadığı için yalnızca görüntüye dayanıyor; yanlışsa aşağıdan değiştirebilirsiniz.'),
          candidates: candidateChips
        },
        topFamous.record.title
      );
    }

    // B) Hassas konumda çok yakın (< 250 m) Vikipedi kaydı + görsel teyit
    const closeGpsVisualMatch = preciseFix
      ? landmarksAndExtras.find(
          (r) => r.kind === 'extra_candidate' && typeof r.dist === 'number' && r.dist <= 250 && r.prob >= 0.06
        )
      : null;
    if (closeGpsVisualMatch && (!topSpecific || closeGpsVisualMatch.prob >= topSpecific.prob * 0.4)) {
      onProgress?.('Konum ve Vikipedi bilgileri doğrulanıyor...');
      const verified = await buildVerifiedPlaceFromTitle(closeGpsVisualMatch.wikiTitle, {
        gpsLabel: gpsInfo.locationLabel
      });
      return finalize(
        {
          ...verified,
          confidence: 'high',
          analysisNote: `${notePrefix}GPS konumu (${closeGpsVisualMatch.dist} m) ve görsel analiz ile doğrulandı.`,
          candidates: candidateChips
        },
        closeGpsVisualMatch.wikiTitle
      );
    }

    // B2) Fotoğraf bilinen bir yerin hemen yanında çekilmiş ve görüntü bununla çelişmiyor
    const nearLandmarks = landmarksAndExtras.filter(
      (r) => r.kind === 'landmark' && geoById.get(r.id)?.status === 'near'
    );
    const bestNear = nearLandmarks[0];
    if (
      bestNear &&
      bestNear.prob >= 0.05 &&
      (!topSpecific || bestNear.prob >= topSpecific.prob * 0.4) &&
      bestNear.prob >= (topGeneric?.prob ?? 0) * 0.7 &&
      (nearLandmarks.length === 1 || bestNear.prob >= nearLandmarks[1].prob * 1.2)
    ) {
      onProgress?.('Konum ve Vikipedi bilgileri doğrulanıyor...');
      const verified = await buildVerifiedPlaceFromTitle(bestNear.wikiTitle, {
        gpsLabel: gpsInfo.locationLabel
      });
      return finalize(
        {
          ...verified,
          confidence: 'high',
          analysisNote: `${notePrefix}Konum (${formatDistance(geoById.get(bestNear.id).distance)}) ve görsel analiz birlikte doğruladı.`,
          candidates: candidateChips
        },
        bestNear.wikiTitle
      );
    }

    // C) Görsel olarak yüksek güvenli eşleşme (konumla imkânsız olanlar zaten elendi)
    const bestBaselineProb = Math.max(
      topGeneric ? topGeneric.prob : 0,
      topNonLandmark ? topNonLandmark.prob : 0
    );

    // Konum yokken bu genel karşılaştırma güvenilir değildir; yalnızca seçenek sunulur
    const rule = MATCH_RULE;
    const confidentLandmark =
      fix &&
      topSpecific &&
      ((topSpecific.prob >= rule.prob &&
        topSpecific.prob >= bestBaselineProb * rule.overBaseline &&
        topSpecific.prob >= (secondSpecific?.prob ?? 0) * rule.overSecond) ||
        topSpecific.prob >= rule.sure);

    if (confidentLandmark) {
      const chosen = topSpecific;
      onProgress?.('Vikipedi üzerinden yer bilgileri doğrulanıyor...');
      const verified = await buildVerifiedPlaceFromTitle(chosen.wikiTitle || chosen.title, {
        gpsLabel: gpsInfo.locationLabel
      });
      const geoState = geoById.get(chosen.id)?.status;
      return finalize(
        {
          ...verified,
          confidence: geoState === 'near' || chosen.prob >= 0.45 ? 'high' : 'medium',
          analysisNote:
            `${notePrefix}Görsel yapay zekâ eşleşmesi ve Vikipedi doğrulaması (${Math.round(chosen.prob * 100)}% göreli uyum)` +
            ', konumla çelişmiyor.',
          candidates: candidateChips
        },
        chosen.wikiTitle || chosen.title
      );
    }

    // D) Genel tarihi/doğal sahne — dürüst belirsizlik, uydurma bilgi YOK
    return finalize(
      buildUncertainGenericResult(
        topGeneric,
        candidateChips,
        gpsInfo.locationLabel,
        notePrefix +
          (fix
            ? 'Fotoğraf görsel olarak incelendi; konuma uyan yerler arasında yüksek güvenle eşleşen bir yapı bulunamadı.'
            : 'Fotoğrafta konum bilgisi olmadığı için yerin adından emin olunamadı. Aşağıdaki en benzer yerlerden birini seçin, fotoğrafın çekildiği ili belirtin veya yerin adını arayın.')
      ),
      null
    );
  }

  // ---- 4) Görsel model yüklenemezse (çevrimdışı vb.) ----------------------
  if (
    preciseFix &&
    gpsInfo.candidates.length > 0 &&
    typeof gpsInfo.candidates[0].dist === 'number' &&
    gpsInfo.candidates[0].dist <= 150
  ) {
    const verified = await buildVerifiedPlaceFromTitle(gpsInfo.candidates[0].title, {
      gpsLabel: gpsInfo.locationLabel
    });
    return finalize(
      {
        ...verified,
        confidence: 'medium',
        analysisNote: `Görsel yapay zekâ çevrimdışı kaldı; fotoğrafın ${gpsInfo.candidates[0].dist} m yakınındaki GPS kaydına göre getirildi.`,
        candidates: gpsInfo.candidates.slice(0, 4).map((c) => ({ title: c.title, label: c.title, dist: c.dist }))
      },
      gpsInfo.candidates[0].title
    );
  }

  return finalize(
    buildUncertainGenericResult(
      null,
      gpsInfo.candidates.slice(0, 4).map((c) => ({ title: c.title, label: c.title, dist: c.dist })),
      gpsInfo.locationLabel,
      `${fix ? 'Görsel' : 'Fotoğrafta konum (GPS) verisi bulunamadı ve görsel'} yapay zekâ modeline erişilemedi${clipErrorMsg ? ` (${clipErrorMsg})` : ''}. Yanlış bilgi vermemek için otomatik yer tahmini yapılmadı.`
    ),
    null
  );
}
