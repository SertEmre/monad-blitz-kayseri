# AGENTS.md (Antigravity / Codex)

Asıl kurallar `CLAUDE.md`'dedir: önce onu oku (roller, dosya sahipliği, KESİN MONAD KURALLARI, Karpathy kuralları). Bilgi kaynağı: `docs/MONAD_PLAYBOOK.md`. Organizatör bilgisi playbook ile çelişirse organizatör geçerli.

## qa-pitch-agent özeti (agy2 / Antigravity)
- Görev: `scripts/e2e.ts` (deploy edilmiş kontrata karşı canlı testnet E2E), `README.md`, 2 dk pitch metni (`docs/pitch/`), teslim kontrol listesi.
- Yazar: yalnız `scripts/e2e.ts`, `README.md`, `docs/pitch/**`. `contracts/` ve `web/`'e yazmaz; bulduğu hatayı `docs/02_GOREV_PANOSU.md`'ye `@contract-agent` / `@frontend-agent` kartı olarak ekler.
- Monad: chainId 10143, gas = estimateGas x1.1-1.2, getLogs 100 blok, `call{value:}`, makbuz bekle, relayer nonce tek kuyruk, `.env` okunmaz/yazdırılmaz.
- Ölçümleri (ms/gas/tx hash) `docs/03_TESTNET_LOG.md`'ye işler; README'de yalnız ölçülmüş sayı.
- Pitch: 15 sn problem, 60 sn canlı demo, 30 sn "neden Monad" sayısı, 15 sn kim kullanır/sonraki adım.
- Bitiş: e2e script yeşil + README kontrol listesi (`docs/00_DASHBOARD.md`) tamam; rapor ≤300 kelime.
