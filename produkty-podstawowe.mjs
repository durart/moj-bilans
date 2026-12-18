import { MCDONALDS_MENU } from './mcdonalds-menu.mjs';
import { PRODUCE_FOODS } from './owoce-warzywa.mjs';
import { BIEDRONKA_SNACKS } from './przekaski-biedronka.mjs';
import { BIEDRONKA_BAKERY } from './pieczywo-biedronka.mjs';
import { YELLOW_CHEESES } from './sery-zolte.mjs';
import { POLISH_STAPLES } from './polskie-produkty.mjs';
import { POLISH_DISHES } from './polskie-dania.mjs';
import { LABELED_PRODUCTS } from './produkty-z-etykiet.mjs';
import { BALERON_REFERENCE } from './baleron.mjs';
import { CEBULARZE } from './cebularz.mjs';
import { BAKADOR_CHILI } from './bakador-chili.mjs';
import { MULLER_RISO } from './muller-riso.mjs';
/**
 * Mój Bilans – baza podstawowych produktów (wartości ORIENTACYJNE na 100 g/ml).
 * Nie jest to baza produktów konkretnych marek ani dokumentacja medyczna.
 * Zmiany przygotowane jako niezależny moduł – nie modyfikują dziennika użytkownika.
 */
const entry = (id, name, kcal, protein, fat, carbs, aliases = [], unit = 'g') =>
  Object.freeze({
    id: `base:${id}`, name, aliases: Object.freeze(aliases),
    kcal, protein, fat, carbs, unit, source: 'Baza podstawowa – wartości orientacyjne'
  });

// Oficjalne wartości na 100 ml, bez przypisywania jednego EAN do wielu pojemności.
const beer = (id, name, brand, kcal, carbs, sourceUrl, aliases, protein = 0, sourceName = 'Grupa Żywiec') => Object.freeze({
  id: 'beer:' + id, name, brand, kcal, protein, fat: 0, carbs,
  aliases: Object.freeze(aliases), unit: 'ml', category: 'beer',
  sourceName, verification: 'beer-manufacturer', sourceUrl, isEstimate: false
});
const BEERS = Object.freeze([
  beer('zywiec-jasne-pelne', 'Piwo Żywiec Jasne Pełne', 'Żywiec', 45, 3.1,
    'https://strona.zywiec.com.pl/produkty/zywiec-jasne-pelne/', ['żywiec zwykły', 'piwko żywiec', 'żywiec 5.5']),
  beer('zywiec-zero', 'Piwo Żywiec Jasne Pełne 0,0%', 'Żywiec', 22, 5.3,
    'https://strona.zywiec.com.pl/produkty/zywiec-jasne-pelne-zero/', ['żywiec zero', 'piwo bezalkoholowe', 'żywiec bezalkoholowy']),
  beer('warka-classic', 'Piwo Warka Classic', 'Warka', 40, 2.6,
    'https://grupazywiec.pl/marki/warka-jasne-pelne/', ['warka jasne pełne', 'piwo warka']),
  beer('zywiec-biale', 'Piwo Żywiec Białe Pszeniczne', 'Żywiec', 44, 3.7,
    'https://strona.zywiec.com.pl/produkty/zywiec-biale/', ['żywiec białe', 'białe żywiec']),
  beer('zywiec-biale-zero', 'Piwo Żywiec Białe Pszeniczne 0,0%', 'Żywiec', 20, 5,
    'https://strona.zywiec.com.pl/produkty/zywiec-biale-zero/', ['żywiec białe zero', 'żywiec białe bezalkoholowe']),
  beer('ksiazece-zlote-pszeniczne', 'Piwo Książęce Złote Pszeniczne', 'Książęce', 43, 3.5,
    'https://www.abcalkoholu.pl/co-zawiera-piwo/wartosci-odzywcze/', ['książęce pszeniczne', 'złote pszeniczne'], 0.6, 'Kompania Piwowarska'),
  beer('ksiazece-zlote-pszeniczne-zero', 'Piwo Książęce Złote Pszeniczne Bezalkoholowe', 'Książęce', 22, 6.1,
    'https://www.abcalkoholu.pl/co-zawiera-piwo/wartosci-odzywcze/', ['książęce pszeniczne zero', 'książęce 0,0%', 'piwo bezalkoholowe'], 0, 'Kompania Piwowarska'),
  beer('ksiazece-pszeniczne-mango', 'Piwo Książęce Pszeniczne z nutą mango', 'Książęce', 42, 3.5,
    'https://www.abcalkoholu.pl/co-zawiera-piwo/wartosci-odzywcze/', ['książęce mango', 'piwo pszeniczne mango'], 0.5, 'Kompania Piwowarska'),
  beer('heineken-original', 'Piwo Heineken Original', 'Heineken', 42, 3.2,
    'https://www.heineken.com/pl/pl/produkty/the-can/', ['heineken', 'piwo heineken'], 0, 'Heineken')
]);

const LEGACY_BASIC_FOODS = Object.freeze([
  entry('potato-boiled', 'Ziemniaki gotowane w wodzie', 81, 2.1, 0.1, 18.4, ['ziemniaki', 'ziemniak', 'kartofle gotowane', 'kartofle', 'pyry', 'ziemniaki bez tłuszczu']),
  entry('potato-raw', 'Ziemniaki surowe', 77, 2.0, 0.1, 17.0, ['ziemniaki', 'ziemniak', 'surowy ziemniak', 'kartofle surowe']),
  entry('potato-baked', 'Ziemniaki pieczone bez tłuszczu', 93, 2.5, 0.1, 21.2, ['ziemniaki', 'ziemniaki pieczone', 'pieczony ziemniak', 'kartofle pieczone']),
  entry('rice-white-cooked', 'Ryż biały gotowany', 130, 2.7, 0.3, 28.2, ['ryż', 'ryz', 'ryż biały', 'ryż po ugotowaniu']),
  entry('rice-brown-cooked', 'Ryż brązowy gotowany', 123, 2.7, 1.0, 25.6, ['ryż', 'ryz', 'ryż brązowy']),
  entry('rice-white-dry', 'Ryż biały suchy', 360, 7.0, 0.7, 80.0, ['ryż', 'ryz', 'ryż przed gotowaniem', 'suchy ryż']),
  entry('pasta-cooked', 'Makaron pszenny gotowany', 158, 5.8, 0.9, 30.9, ['makaron', 'spaghetti gotowane', 'makaron po ugotowaniu']),
  entry('pasta-dry', 'Makaron pszenny suchy', 350, 12.0, 1.5, 72.0, ['makaron', 'makaron przed gotowaniem']),
  entry('oats', 'Płatki owsiane suche', 370, 13.5, 7.0, 59.0, ['owsianka', 'płatki owsiane', 'platki owsiane']),
  entry('buckwheat-cooked', 'Kasza gryczana gotowana', 92, 3.4, 0.6, 19.9, ['kasza', 'gryczana', 'kasza gryczana']),
  entry('chicken-raw', 'Pierś z kurczaka surowa bez skóry', 110, 23.0, 1.5, 0.0, ['pierś kurczaka', 'piers kurczaka', 'kurczak', 'filet z kurczaka']),
  entry('chicken-cooked', 'Pierś z kurczaka gotowana bez skóry', 165, 31.0, 3.6, 0.0, ['pierś kurczaka', 'piers kurczaka', 'kurczak gotowany', 'filet z kurczaka gotowany']),
  entry('turkey-raw', 'Pierś z indyka surowa bez skóry', 107, 24.0, 1.2, 0.0, ['indyk', 'pierś indyka', 'piers indyka']),
  entry('salmon', 'Łosoś surowy', 208, 20.0, 13.0, 0.0, ['łosoś', 'losos', 'ryba łosoś']),
  entry('tuna-water', 'Tuńczyk w wodzie, odsączony', 116, 26.0, 1.0, 0.0, ['tuńczyk', 'tunczyk', 'tuńczyk w sosie własnym']),
  entry('trout', 'Pstrąg surowy', 141, 20.5, 6.2, 0.0, ['pstrąg', 'pstrag']),
  entry('egg', 'Jajko kurze całe', 143, 12.6, 9.5, 0.7, ['jajka', 'jajko', 'jajo']),
  entry('egg-white', 'Białko jaja kurzego', 52, 11.0, 0.2, 0.7, ['białko jajka', 'bialko jajka', 'białka jaj']),
  entry('milk-32', 'Mleko 3,2%', 61, 3.2, 3.2, 4.7, ['mleko', 'mleko pełne'], 'ml'),
  entry('milk-20', 'Mleko 2%', 50, 3.4, 2.0, 4.8, ['mleko'], 'ml'),
  entry('milk-05', 'Mleko 0,5%', 38, 3.5, 0.5, 5.0, ['mleko'], 'ml'),
  entry('skyr', 'Skyr naturalny', 60, 11.0, 0.2, 4.0, ['skyr', 'jogurt typu skyr']),
  entry('cottage', 'Serek wiejski naturalny', 97, 11.0, 5.0, 2.3, ['serek wiejski', 'serek ziarnisty']),
  entry('quark-lean', 'Twaróg chudy', 99, 19.8, 0.5, 3.5, ['twaróg', 'twarog', 'ser biały chudy']),
  entry('roll-wheat', 'Bułka kajzerka', 270, 9.0, 1.7, 55.0, ['kajzerka', 'bułka', 'bulka', 'bułka pszenna']),
  entry('bread-rye', 'Chleb żytni', 230, 6.0, 1.5, 48.0, ['chleb', 'chleb razowy', 'chleb żytni']),
  entry('banana', 'Banan', 89, 1.1, 0.3, 22.8, ['banany']),
  entry('apple', 'Jabłko ze skórką', 52, 0.3, 0.2, 13.8, ['jabłko', 'jablko', 'jabłka', 'jablka']),
  entry('tomato', 'Pomidor surowy', 18, 0.9, 0.2, 3.9, ['pomidor', 'pomidory']),
  entry('cucumber', 'Ogórek świeży ze skórką', 15, 0.7, 0.1, 3.6, ['ogórek', 'ogorek', 'ogórki świeże']),
  entry('carrot', 'Marchew surowa', 41, 0.9, 0.2, 9.6, ['marchew', 'marchewka', 'marchewki']),
  entry('broccoli', 'Brokuł gotowany', 35, 2.4, 0.4, 7.2, ['brokuły', 'brokuly', 'brokuł']),
  entry('oil-olive', 'Oliwa z oliwek', 884, 0.0, 100.0, 0.0, ['oliwa', 'oliwa z oliwek']),
  entry('oil-rapeseed', 'Olej rzepakowy', 884, 0.0, 100.0, 0.0, ['olej', 'olej rzepakowy']),
  entry('butter', 'Masło 82%', 744, 0.5, 82.0, 0.7, ['masło', 'maslo']),
]);

// Owoce/warzywa mają wspólną, jawnie oznaczoną bazę wartości dla części jadalnej.
// Zastępujemy 6 wcześniejszych uproszczonych rekordów, by uniknąć dubli.
const REPLACED_IDS = new Set(['base:banana','base:apple','base:tomato',
  'base:cucumber','base:carrot','base:broccoli']);
// Karta Auchan dla ciasta oraz odrębny, jawny szacunek gotowego wypieku.
const AUCHAN_PASTRY_FOODS = Object.freeze([
  Object.freeze({
    id: 'auchan:ciasto-francuskie-275g', code: '5904215110378', ean: '5904215110378',
    name: 'Ciasto francuskie Auchan (surowe)', brand: 'Auchan',
    aliases: Object.freeze(['ciasto francuskie', 'ciasto francuskie na papierze', 'ciasto francuskie auchan 275 g', 'puff pastry']),
    kcal: 378, protein: 4.9, fat: 23, carbs: 33, fiber: 2, unit: 'g',
    storeKeys: Object.freeze(['auchan']), verification: 'retailer-product-card', isEstimate: false,
    sourceName: 'Auchan',
    sourceUrl: 'https://zakupy.auchan.pl/products/ciasto-francuskie-na-papierze-do-pieczenia-auchan-275-g/00998924',
    note: 'Wartości z karty Auchan na 100 g surowego ciasta, przed pieczeniem.'
  }),
  Object.freeze({
    id: 'auchan:parowka-w-ciescie-francuskim-estimate',
    name: 'Parówka w cieście francuskim – Auchan (szacunek)',
    aliases: Object.freeze(['parówka w cieście francuskim', 'parówki w cieście francuskim', 'parówka w cieście Auchan', 'parówka w cieście 110 g']),
    kcal: 406, protein: 9.4, fat: 31, carbs: 22, unit: 'g',
    storeKeys: Object.freeze(['auchan']), verification: 'comparable-product-estimate', isEstimate: true,
    sourceName: 'Porównywalny wypiek Inter Europol, karta dystrybutora eSavpol',
    sourceUrl: 'https://esavpol.pl/22106-parowka-w-ciescie-francuskim-110g-60szt-inter-europol-239355927',
    note: 'Auchan podaje 110 g na sztukę, ale nie publikuje makro. Szacunek na podstawie podobnej parówki w cieście, nie etykieta Auchan.'
  }),
  Object.freeze({
    id: 'auchan:bulka-z-kruszonka-100g',
    name: 'Bułka z kruszonką Auchan', brand: 'Auchan',
    aliases: Object.freeze(['drożdżówka z kruszonką', 'bułka drożdżowa z kruszonką', 'bułeczka z kruszonką', 'drożdżówka Auchan']),
    kcal: 396, protein: 9.3, fat: 13, carbs: 58, unit: 'g',
    storeKeys: Object.freeze(['auchan']), verification: 'retailer-product-card', isEstimate: false,
    sourceName: 'Auchan Zielona Góra',
    sourceUrl: 'https://auchan.zielonagora.schiever.com.pl/drozdzowka-z-kruszonka-100-g/3-63-27414',
    note: 'Karta bułki drożdżowej z kruszonką, bez nadzienia. Masa netto jednej sztuki w karcie: 100 g.'
  })
]);

const CULINEO_SWEET_SOUR = Object.freeze({
  id: 'biedronka:culineo-sos-slodko-kwasny-520g', code: '5900397735880', ean: '5900397735880',
  name: 'Sos słodko-kwaśny Culineo 520 g', brand: 'Culineo',
  aliases: Object.freeze(['sos słodko kwaśny z biedronki', 'sos słodko-kwaśny słoik', 'sos słodko kwaśny culineo']),
  kcal: 92, protein: 0.7, fat: 0.5, carbs: 21, fiber: 1.8, unit: 'g',
  storeKeys: Object.freeze(['biedronka']), verification: 'community-label-reference', isEstimate: true,
  sourceName: 'Open Food Facts',
  sourceUrl: 'https://world.openfoodfacts.org/product/5900397735880',
  note: 'Wartości dla słoika Culineo z Open Food Facts, niepotwierdzone z Twoją etykietą. Tłuszcz na 100 g: poniżej 0,5 g (w kalkulatorze przyjęto 0,5 g).'
});

export const BASIC_FOODS = Object.freeze([
  ...LEGACY_BASIC_FOODS.filter(food => !REPLACED_IDS.has(food.id)),
  ...PRODUCE_FOODS,
  ...BIEDRONKA_SNACKS,
  ...BIEDRONKA_BAKERY,
  ...YELLOW_CHEESES,
  ...POLISH_STAPLES,
  ...POLISH_DISHES,
  ...LABELED_PRODUCTS,
  ...BALERON_REFERENCE,
  ...CEBULARZE,
  ...BAKADOR_CHILI,
  ...MULLER_RISO,
  ...BEERS,
  ...AUCHAN_PASTRY_FOODS,
  ...MCDONALDS_MENU,
  CULINEO_SWEET_SOUR
]);
