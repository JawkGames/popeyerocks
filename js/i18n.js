import { LANGUAGES } from './languages.js';
import { read, save } from './save.js';
export { LANGUAGES };
// The title is invariant across all 16 locales.
export const gameTitle = 'Popeye Rocks';
const data = {
  en: 'Play|Wave|Pause|Resume|Menu|Game over|One more life|Wave clear|Best|Spinach|Language|Retry|Shop|Fire|Dash|Fire rate|Shield|Lives',
  tr: 'Oyna|Dalga|Duraklat|Devam|Menü|Oyun bitti|Bir hak daha|Dalga tamam|Rekor|Ispanak|Dil|Tekrar|Dükkan|ATEŞ|ATILMA|Atış hızı|Kalkan|Can',
  es: 'Jugar|Oleada|Pausa|Seguir|Menú|Fin|Una vida más|¡Superada!|Récord|Espinaca|Idioma|Reintentar|Tienda|Fuego|Impulso|Cadencia|Escudo|Vidas',
  fr: 'Jouer|Vague|Pause|Reprendre|Menu|Fin|Une vie de plus|Victoire !|Record|Épinards|Langue|Rejouer|Boutique|Tir|Ruée|Cadence|Bouclier|Vies',
  de: 'Spielen|Welle|Pause|Weiter|Menü|Spielende|Noch ein Leben|Geschafft!|Rekord|Spinat|Sprache|Neustart|Laden|Feuer|Schub|Feuerrate|Schild|Leben',
  pt: 'Jogar|Onda|Pausa|Voltar|Menu|Fim de jogo|Mais uma vida|Concluída!|Recorde|Espinafre|Idioma|Repetir|Loja|Atirar|Impulso|Cadência|Escudo|Vidas',
  ru: 'Играть|Волна|Пауза|Далее|Меню|Конец игры|Ещё жизнь|Победа!|Рекорд|Шпинат|Язык|Снова|Магазин|Огонь|Рывок|Скорострельность|Щит|Жизни',
  id: 'Main|Gelombang|Jeda|Lanjut|Menu|Tamat|Satu nyawa lagi|Berhasil!|Rekor|Bayam|Bahasa|Ulang|Toko|Tembak|Pacu|Laju tembak|Perisai|Nyawa',
  vi: 'Chơi|Đợt|Tạm dừng|Tiếp tục|Menu|Kết thúc|Thêm một mạng|Hoàn tất!|Kỷ lục|Cải bó xôi|Ngôn ngữ|Chơi lại|Cửa hàng|Bắn|Lướt|Tốc độ bắn|Khiên|Mạng',
  ja: 'プレイ|ウェーブ|一時停止|再開|メニュー|ゲーム終了|もう一機|クリア！|最高|ほうれん草|言語|再挑戦|ショップ|発射|ダッシュ|連射速度|シールド|残機',
  zh: '开始|波次|暂停|继续|菜单|游戏结束|再来一条命|过关！|最高分|菠菜|语言|重试|商店|射击|冲刺|射速|护盾|生命',
  ko: '시작|웨이브|일시 정지|계속|메뉴|게임 종료|목숨 추가|성공!|최고|시금치|언어|재시도|상점|발사|돌진|발사 속도|보호막|목숨',
  hi: 'खेलें|लहर|विराम|जारी रखें|मेनू|खेल खत्म|एक और जीवन|सफल!|रिकॉर्ड|पालक|भाषा|फिर खेलें|दुकान|गोली|झपटें|गोली की गति|ढाल|जीवन',
  ar: 'العب|موجة|توقف|استئناف|القائمة|انتهت اللعبة|حياة إضافية|نجحت!|الأفضل|سبانخ|اللغة|إعادة|المتجر|إطلاق|اندفاع|سرعة الإطلاق|درع|حياة',
  bn: 'খেলুন|ঢেউ|বিরতি|চালিয়ে যান|মেনু|খেলা শেষ|আরেকটি জীবন|সফল!|সেরা|পালং|ভাষা|আবার|দোকান|গুলি|ছুটুন|গুলির গতি|ঢাল|জীবন',
  ur: 'کھیلیں|لہر|وقفہ|جاری رکھیں|مینو|کھیل ختم|ایک اور جان|کامیابی!|ریکارڈ|پالک|زبان|دوبارہ|دکان|فائر|جھپٹیں|فائر کی رفتار|ڈھال|جانیں',
};
let lang = read('lang', navigator.language.split('-')[0]);
export function select(k) {
  lang = k;
  save('lang', k);
}
export const t = (i) => (data[lang] || data.en).split('|')[i];
