// Kayıt senaryosu: TEK DOSYA. 3D site birleşince yalnız BASE_URL / adımlar değişir, sonra `npm run kayit`.
// Her adım bir "çekim" üretir: tam ekran PNG (DPR 2) + tıklanacak öğenin kutusu (CSS px).
// `click`: bu karede imlecin gideceği ve tıklayacağı öğe (Playwright locator metni).
// `center`: tıklanacak öğeyi ekranın ortasına kaydır (altta kesilmesin).
// `act`: ekran görüntüsünden SONRA gerçekten tıklanır (sonraki çekim bu tıklamanın sonucudur).
export const BASE_URL = process.env.KAYIT_URL ?? "http://localhost:3005";
export const VIEWPORT = { width: 1440, height: 900 };
export const DPR = 2;

export const ADIMLAR = [
  // 1) Borçlu: sihirbaz (gerçek etkileşim: aynı sayfada adım adım tıklanır)
  { id: "al-1", center: true, url: "/onizleme?ekran=al-1", click: "role=button[name='Devam']", act: true },
  { id: "al-2", center: true, click: "role=button[name='Devam']", act: true },
  { id: "al-3", center: true, click: "role=button[name='Devam']", act: true },
  { id: "al-4", center: true, click: "role=button[name='Talebi aç ve teminatı kilitle']" },
  // 2) Onay anı (toast)
  { id: "onay-bekliyor", url: "/onizleme?ekran=onay-bekliyor", focus: "text=Kredi talebi" },
  { id: "onay-tamam", url: "/onizleme?ekran=onay-tamam", focus: "text=412" },
  // 3) Kefil: talep listesi -> borçlunun sicili -> kefil ol
  { id: "kefil", url: "/onizleme?ekran=kefil", click: "a[href='/kredi/14']" },
  { id: "detay-talep", url: "/onizleme?ekran=detay-talep", click: "text=Borçlunun sicili", act: true },
  { id: "detay-sicil", click: "role=button[name=/Kefil ol ve parayı ver/]" },
  // 4) Taksit / tümünü öde
  { id: "detay-borclu", url: "/onizleme?ekran=detay-borclu", click: "role=button[name=/Tümünü öde/]" },
  { id: "detay-odendi", url: "/onizleme?ekran=detay-odendi", focus: "text=Ödendi" },
  // 5) Kredilerim + hesap/defter
  { id: "kredilerim", url: "/onizleme?ekran=kredilerim", focus: "role=tab[name=/Kredilerim/]" },
  { id: "hesap", url: "/onizleme?ekran=hesap", focus: "role=dialog" },
];
