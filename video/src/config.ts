// Videodaki tüm "gerçek" değerler tek yerde. Teslim kuralı: kontrat adresi videoda görünür.
export const CONTRACT = "0xa3f50a261E836B8572833429469203c4fCd00bC9";
export const REPO = "github.com/SertEmre/monad-blitz-kayseri";
export const CHAIN = "Monad Testnet · chainId 10143";

// Makbuz süresi. Şu an /onizleme statik örnek verisinden (412). CLAUDE.md §3.12: sahnede yalnız ölçülmüş sayı.
// Çekim günü docs/03_TESTNET_LOG.md'deki send->receipt ölçümüyle değiştir ve RECEIPT_MEASURED = true yap.
export const RECEIPT_MS = 412;
export const RECEIPT_MEASURED = false;

// UI çekimleri /onizleme (statik örnek veri) sayfasından; dürüstlük etiketi açık kalır.
export const UI_IS_PREVIEW = true;

export const FPS = 60;
export const SCENES = { intro: 540, problem: 720, demo: 3060, why: 720, outro: 480 } as const;
export const T = 30; // geçiş süresi (kare)
