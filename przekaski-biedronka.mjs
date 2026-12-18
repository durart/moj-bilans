// Gramatura jednej sztuki i wartość odżywcza na 100 g.
const catalog = 'https://www.biedronka.pl/pl/pieczywo';
const label = catalog + '?page=skladniki';
const shop = 'https://zakupy.biedronka.pl/biedronka-';
const records = [
  ['flauto', 'Flauto z pomidorami i mozzarellą',120,201,8.4,4.4,32,null,['flauto margherita']],
  ['kurczak-curry','Przekąska z kurczakiem curry',95,243,8.91,7.97,32.08,null,['kurczak curry','przekąska kurczak z curry']],
  ['borek-szpinak','Börek ze szpinakiem i serem',75,324,6.2,18,34,2.1,['borek ze szpinakiem','burek szpinak']],
  ['zapiekanka','Zapiekanka z pieczarkami, szynką, serem i ketchupem',150,288,10.1,15.3,25.9,null,['zapiekanka szynka ser','zapiekanka z pieczarkami']],
  ['tost-szynka-ser','Tost z szynką i serem',120,259,9.2,9.4,33.4,2,['tost szynka ser']],
  ['bagietka-czosnkowa','Bagietka czosnkowa',165,320,8.2,9.6,49,2.3,['bagietka z czosnkiem'],'bagietka-czosnkowa-165-g-0000002111.html'],
  ['mini-pizza-salami','Mini pizza z salami',130,272,10.31,9.02,35.3,null,['pizza salami','pizzerka salami'],null,'Dane wariantu 130 g. W sprzedaży występuje także inna wersja 125 g.'],
  ['hot-dog-berlinka','Hot dog z berlinką i sosem',120,352,9.6,23.8,24.2,null,['berlinka w cieście','hotdog berlinka'],'hot-dog-z-berlinka-i-sosem-120-g-0000004823.html'],
  ['pinsa-capriciosa','Pinsa capriciosa',150,235,9,6.1,32,null,['pinsa capricciosa']],
  ['pinsa-margherita','Pinsa margherita',130,257,11,7.1,33,null,['pinsa margarita']],
  ['chlebek-bananowy','Chlebek bananowy',170,356,5.6,18,42,1.7,['ciasto bananowe']],
  ['cynamonka','Cynamonka',100,410,6.9,19,53,2.9,['bułka cynamonowa','cynamonowa drożdżówka']],
  ['trojkat-serek','Trójkąt ze słodkim serkiem',80,409,7.36,25.6,37,null,['trójkąt z serkiem']],
  ['croissant-maslany','Croissant maślany',60,409,7.8,21,46,2.3,['rogal croissant z masłem','rogalik maślany'],'rogalik-croissant-60-g-0000007100.html'],
  ['croissant-orzech-kakao','Croissant z nadzieniem orzechowo-kakaowym',85,414,8.5,21.4,45.4,2.8,['croissant orzechowy','croissant czekoladowy'],'croissant-z-nadzieniem-orzechowo-kakaowym-85-g-0000005073.html'],
  ['ciacho-kruszonka','Ciacho z kruszonką',250,319,7,9.3,51,1.6,['ciasto z kruszonką']],
  ['rozek-jablko','Rożek z jabłkiem',95,352,4,17,45,1.4,['rożek jabłkowy'],'rozek-z-jablkiem-95-g-0000009006.html'],
  ['duet-truskawka','Ciastko Duet truskawkowy',94,359,5.3,20,40,1.6,['duet truskawkowy','ciastko truskawkowo-budyniowe'],null,'Masa 94 g z katalogu. Makro orientacyjne: przeliczone z tabeli wariantu 100 g; sprawdź etykietę.',true],
  ['chalka-kruszonka','Chałka ręcznie zawijana z kruszonką',320,347,7.7,8.5,59,1.9,['chałka z kruszonką']],
];

export const BIEDRONKA_SNACKS = Object.freeze(records.map(([slug, name, amount, kcal, protein, fat, carbs, fiber, aliases, card, note, estimate]) => {
  const scale = value => value * amount / 100;
  return Object.freeze({
    id: 'bakery:biedronka:snack:' + slug, name, brand: 'Biedronka', category: 'bakery',
    storeKeys: Object.freeze(['biedronka']), unit: 'g', packGrams: amount, kcal, protein, fat, carbs,
    ...(fiber === null ? {} : { fiber }),
    aliases: Object.freeze([...aliases, name + ' Biedronka', 'wypieki biedronka', 'przekąski biedronka']),
    sourceName: 'Biedronka — dane pieczywa', sourceUrl: card ? shop + card : label,
    verification: 'biedronka-bakery-piece', verifiedAt: '2026-12-18',
    isEstimate: Boolean(estimate), note: note || 'Dane na 100 g z Biedronki. W zależności od dostawcy receptura może się różnić.',
    serving: Object.freeze({ amount, unit:'g', kind:'piece', kcal:scale(kcal), protein:scale(protein), fat:scale(fat), carbs:scale(carbs) }),
  });
}));
