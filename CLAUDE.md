# Popeye Rocks

Yatay 1280 × 720 oyun alanı. Phaser 4 Canvas sahnesi ve girişler js/main.js içinde. Dünya js/game.js içinde 60 Hz sabit adımla ilerler. Kaya, rakip, güç ve dükkân verileri js/config.js içindedir. Kalıcı kayıtlar pr. öneki kullanır.

Kaynak PNG sayfalarından atlas, kapak ve simge üretmek için Node 22.12+ ile npm ci ve node tools/sprites.mjs çalıştırılır. Gemiler 3 × 3, nesneler 4 × 4 dilimlenir. Yerel Chromium ve Python Playwright ile python tools/smoke.py geçici bir yerel sunucu açar.

Android hazırlığı scripts/hazirla.js ile yapılır. İş akışı elle veya mobil dalına gönderimle tetiklenir. Debug varyantında config.js kaynak önceliğiyle değiştirilir. Tarayıcı ve debug ödülleri yereldir.
