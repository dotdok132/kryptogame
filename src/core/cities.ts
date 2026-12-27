export type CityRegion = 'eu' | 'am' | 'other';

export interface CityRecord {
  id: string;
  nameRu: string;
  nameEn: string;
  nameUk: string;
  countryRu: string;
  region: CityRegion;
  iata: string;
  lat: number;
  lon: number;
  utcOffset: number;
}

export const WORLD_CITIES: CityRecord[] = [
  // Europe (Western, Central, Northern, Southern, UK, Ukraine, Baltics)
  { id: 'lon', nameRu: 'Лондон', nameEn: 'London', nameUk: 'Лондон', countryRu: 'Великобритания', region: 'eu', iata: 'LHR', lat: 51.5074, lon: -0.1278, utcOffset: 0 },
  { id: 'man', nameRu: 'Манчестер', nameEn: 'Manchester', nameUk: 'Манчестер', countryRu: 'Великобритания', region: 'eu', iata: 'MAN', lat: 53.4808, lon: -2.2426, utcOffset: 0 },
  { id: 'edi', nameRu: 'Эдинбург', nameEn: 'Edinburgh', nameUk: 'Единбург', countryRu: 'Великобритания', region: 'eu', iata: 'EDI', lat: 55.9533, lon: -3.1883, utcOffset: 0 },
  { id: 'gla', nameRu: 'Глазго', nameEn: 'Glasgow', nameUk: 'Глазго', countryRu: 'Великобритания', region: 'eu', iata: 'GLA', lat: 55.8642, lon: -4.2518, utcOffset: 0 },
  { id: 'dub', nameRu: 'Дублин', nameEn: 'Dublin', nameUk: 'Дублін', countryRu: 'Ирландия', region: 'eu', iata: 'DUB', lat: 53.3498, lon: -6.2603, utcOffset: 0 },
  { id: 'rek', nameRu: 'Рейкьявик', nameEn: 'Reykjavik', nameUk: 'Рейкʼявік', countryRu: 'Исландия', region: 'eu', iata: 'KEF', lat: 64.1466, lon: -21.9426, utcOffset: 0 },
  { id: 'par', nameRu: 'Париж', nameEn: 'Paris', nameUk: 'Париж', countryRu: 'Франция', region: 'eu', iata: 'CDG', lat: 48.8566, lon: 2.3522, utcOffset: 1 },
  { id: 'lyo', nameRu: 'Лион', nameEn: 'Lyon', nameUk: 'Ліон', countryRu: 'Франция', region: 'eu', iata: 'LYS', lat: 45.764, lon: 4.8357, utcOffset: 1 },
  { id: 'mrs', nameRu: 'Марсель', nameEn: 'Marseille', nameUk: 'Марсель', countryRu: 'Франция', region: 'eu', iata: 'MRS', lat: 43.2965, lon: 5.3698, utcOffset: 1 },
  { id: 'nce', nameRu: 'Ницца', nameEn: 'Nice', nameUk: 'Ніцца', countryRu: 'Франция', region: 'eu', iata: 'NCE', lat: 43.7102, lon: 7.262, utcOffset: 1 },
  { id: 'bod', nameRu: 'Бордо', nameEn: 'Bordeaux', nameUk: 'Бордо', countryRu: 'Франция', region: 'eu', iata: 'BOD', lat: 44.8378, lon: -0.5792, utcOffset: 1 },
  { id: 'tls', nameRu: 'Тулуза', nameEn: 'Toulouse', nameUk: 'Тулуза', countryRu: 'Франция', region: 'eu', iata: 'TLS', lat: 43.6047, lon: 1.4442, utcOffset: 1 },
  { id: 'ams', nameRu: 'Амстердам', nameEn: 'Amsterdam', nameUk: 'Амстердам', countryRu: 'Нидерланды', region: 'eu', iata: 'AMS', lat: 52.3676, lon: 4.9041, utcOffset: 1 },
  { id: 'rtm', nameRu: 'Роттердам', nameEn: 'Rotterdam', nameUk: 'Роттердам', countryRu: 'Нидерланды', region: 'eu', iata: 'RTM', lat: 51.9244, lon: 4.4777, utcOffset: 1 },
  { id: 'bru', nameRu: 'Брюссель', nameEn: 'Brussels', nameUk: 'Брюссель', countryRu: 'Бельгия', region: 'eu', iata: 'BRU', lat: 50.8503, lon: 4.3517, utcOffset: 1 },
  { id: 'anr', nameRu: 'Антверпен', nameEn: 'Antwerp', nameUk: 'Антверпен', countryRu: 'Бельгия', region: 'eu', iata: 'ANR', lat: 51.2194, lon: 4.4025, utcOffset: 1 },
  { id: 'lux', nameRu: 'Люксембург', nameEn: 'Luxembourg', nameUk: 'Люксембург', countryRu: 'Люксембург', region: 'eu', iata: 'LUX', lat: 49.6116, lon: 6.1319, utcOffset: 1 },
  { id: 'ber', nameRu: 'Берлин', nameEn: 'Berlin', nameUk: 'Берлін', countryRu: 'Германия', region: 'eu', iata: 'BER', lat: 52.52, lon: 13.405, utcOffset: 1 },
  { id: 'ham', nameRu: 'Гамбург', nameEn: 'Hamburg', nameUk: 'Гамбург', countryRu: 'Германия', region: 'eu', iata: 'HAM', lat: 53.5511, lon: 9.9937, utcOffset: 1 },
  { id: 'muc', nameRu: 'Мюнхен', nameEn: 'Munich', nameUk: 'Мюнхен', countryRu: 'Германия', region: 'eu', iata: 'MUC', lat: 48.1351, lon: 11.582, utcOffset: 1 },
  { id: 'fra', nameRu: 'Франкфурт', nameEn: 'Frankfurt', nameUk: 'Франкфурт', countryRu: 'Германия', region: 'eu', iata: 'FRA', lat: 50.1109, lon: 8.6821, utcOffset: 1 },
  { id: 'cgn', nameRu: 'Кёльн', nameEn: 'Cologne', nameUk: 'Кельн', countryRu: 'Германия', region: 'eu', iata: 'CGN', lat: 50.9375, lon: 6.9603, utcOffset: 1 },
  { id: 'str', nameRu: 'Штутгарт', nameEn: 'Stuttgart', nameUk: 'Штутгарт', countryRu: 'Германия', region: 'eu', iata: 'STR', lat: 48.7758, lon: 9.1829, utcOffset: 1 },
  { id: 'lej', nameRu: 'Лейпциг', nameEn: 'Leipzig', nameUk: 'Лейпциг', countryRu: 'Германия', region: 'eu', iata: 'LEJ', lat: 51.3397, lon: 12.3731, utcOffset: 1 },
  { id: 'drs', nameRu: 'Дрезден', nameEn: 'Dresden', nameUk: 'Дрезден', countryRu: 'Германия', region: 'eu', iata: 'DRS', lat: 51.0504, lon: 13.7373, utcOffset: 1 },
  { id: 'zrh', nameRu: 'Цюрих', nameEn: 'Zurich', nameUk: 'Цюрих', countryRu: 'Швейцария', region: 'eu', iata: 'ZRH', lat: 47.3769, lon: 8.5417, utcOffset: 1 },
  { id: 'gva', nameRu: 'Женева', nameEn: 'Geneva', nameUk: 'Женева', countryRu: 'Швейцария', region: 'eu', iata: 'GVA', lat: 46.2044, lon: 6.1432, utcOffset: 1 },
  { id: 'brn', nameRu: 'Берн', nameEn: 'Bern', nameUk: 'Берн', countryRu: 'Швейцария', region: 'eu', iata: 'BRN', lat: 46.948, lon: 7.4474, utcOffset: 1 },
  { id: 'bsl', nameRu: 'Базель', nameEn: 'Basel', nameUk: 'Базель', countryRu: 'Швейцария', region: 'eu', iata: 'BSL', lat: 47.5596, lon: 7.5886, utcOffset: 1 },
  { id: 'vie', nameRu: 'Вена', nameEn: 'Vienna', nameUk: 'Відень', countryRu: 'Австрия', region: 'eu', iata: 'VIE', lat: 48.2082, lon: 16.3738, utcOffset: 1 },
  { id: 'szg', nameRu: 'Зальцбург', nameEn: 'Salzburg', nameUk: 'Зальцбург', countryRu: 'Австрия', region: 'eu', iata: 'SZG', lat: 47.8095, lon: 13.055, utcOffset: 1 },
  { id: 'inn', nameRu: 'Инсбрук', nameEn: 'Innsbruck', nameUk: 'Інсбрук', countryRu: 'Австрия', region: 'eu', iata: 'INN', lat: 47.2692, lon: 11.4041, utcOffset: 1 },
  { id: 'prg', nameRu: 'Прага', nameEn: 'Prague', nameUk: 'Прага', countryRu: 'Чехия', region: 'eu', iata: 'PRG', lat: 50.0755, lon: 14.4378, utcOffset: 1 },
  { id: 'brq', nameRu: 'Брно', nameEn: 'Brno', nameUk: 'Брно', countryRu: 'Чехия', region: 'eu', iata: 'BRQ', lat: 49.1951, lon: 16.6068, utcOffset: 1 },
  { id: 'bts', nameRu: 'Братислава', nameEn: 'Bratislava', nameUk: 'Братислава', countryRu: 'Словакия', region: 'eu', iata: 'BTS', lat: 48.1486, lon: 17.1077, utcOffset: 1 },
  { id: 'waw', nameRu: 'Варшава', nameEn: 'Warsaw', nameUk: 'Варшава', countryRu: 'Польша', region: 'eu', iata: 'WAW', lat: 52.2297, lon: 21.0122, utcOffset: 1 },
  { id: 'krk', nameRu: 'Краков', nameEn: 'Krakow', nameUk: 'Краків', countryRu: 'Польша', region: 'eu', iata: 'KRK', lat: 50.0647, lon: 19.945, utcOffset: 1 },
  { id: 'gdn', nameRu: 'Гданьск', nameEn: 'Gdansk', nameUk: 'Гданськ', countryRu: 'Польша', region: 'eu', iata: 'GDN', lat: 54.352, lon: 18.6466, utcOffset: 1 },
  { id: 'wro', nameRu: 'Вроцлав', nameEn: 'Wroclaw', nameUk: 'Вроцлав', countryRu: 'Польша', region: 'eu', iata: 'WRO', lat: 51.1079, lon: 17.0385, utcOffset: 1 },
  { id: 'poz', nameRu: 'Познань', nameEn: 'Poznan', nameUk: 'Познань', countryRu: 'Польша', region: 'eu', iata: 'POZ', lat: 52.4064, lon: 16.9252, utcOffset: 1 },
  { id: 'bud', nameRu: 'Будапешт', nameEn: 'Budapest', nameUk: 'Будапешт', countryRu: 'Венгрия', region: 'eu', iata: 'BUD', lat: 47.4979, lon: 19.0402, utcOffset: 1 },
  { id: 'lju', nameRu: 'Любляна', nameEn: 'Ljubljana', nameUk: 'Любляна', countryRu: 'Словения', region: 'eu', iata: 'LJU', lat: 46.0569, lon: 14.5058, utcOffset: 1 },
  { id: 'zag', nameRu: 'Загреб', nameEn: 'Zagreb', nameUk: 'Загреб', countryRu: 'Хорватия', region: 'eu', iata: 'ZAG', lat: 45.815, lon: 15.9819, utcOffset: 1 },
  { id: 'spu', nameRu: 'Сплит', nameEn: 'Split', nameUk: 'Спліт', countryRu: 'Хорватия', region: 'eu', iata: 'SPU', lat: 43.5081, lon: 16.4402, utcOffset: 1 },
  { id: 'beg', nameRu: 'Белград', nameEn: 'Belgrade', nameUk: 'Белград', countryRu: 'Сербия', region: 'eu', iata: 'BEG', lat: 44.7866, lon: 20.4489, utcOffset: 1 },
  { id: 'otp', nameRu: 'Бухарест', nameEn: 'Bucharest', nameUk: 'Бухарест', countryRu: 'Румыния', region: 'eu', iata: 'OTP', lat: 44.4268, lon: 26.1025, utcOffset: 2 },
  { id: 'clj', nameRu: 'Клуж', nameEn: 'Cluj-Napoca', nameUk: 'Клуж-Напока', countryRu: 'Румыния', region: 'eu', iata: 'CLJ', lat: 46.7712, lon: 23.6236, utcOffset: 2 },
  { id: 'sof', nameRu: 'София', nameEn: 'Sofia', nameUk: 'Софія', countryRu: 'Болгария', region: 'eu', iata: 'SOF', lat: 42.6977, lon: 23.3219, utcOffset: 2 },
  { id: 'ath', nameRu: 'Афины', nameEn: 'Athens', nameUk: 'Афіни', countryRu: 'Греция', region: 'eu', iata: 'ATH', lat: 37.9838, lon: 23.7275, utcOffset: 2 },
  { id: 'skg', nameRu: 'Салоники', nameEn: 'Thessaloniki', nameUk: 'Салоніки', countryRu: 'Греция', region: 'eu', iata: 'SKG', lat: 40.6401, lon: 22.9444, utcOffset: 2 },
  { id: 'mil', nameRu: 'Милан', nameEn: 'Milan', nameUk: 'Мілан', countryRu: 'Италия', region: 'eu', iata: 'MXP', lat: 45.4642, lon: 9.19, utcOffset: 1 },
  { id: 'rom', nameRu: 'Рим', nameEn: 'Rome', nameUk: 'Рим', countryRu: 'Италия', region: 'eu', iata: 'FCO', lat: 41.9028, lon: 12.4964, utcOffset: 1 },
  { id: 'vce', nameRu: 'Венеция', nameEn: 'Venice', nameUk: 'Венеція', countryRu: 'Италия', region: 'eu', iata: 'VCE', lat: 45.4408, lon: 12.3155, utcOffset: 1 },
  { id: 'flr', nameRu: 'Флоренция', nameEn: 'Florence', nameUk: 'Флоренція', countryRu: 'Италия', region: 'eu', iata: 'FLR', lat: 43.7696, lon: 11.2558, utcOffset: 1 },
  { id: 'nap', nameRu: 'Неаполь', nameEn: 'Naples', nameUk: 'Неаполь', countryRu: 'Италия', region: 'eu', iata: 'NAP', lat: 40.8518, lon: 14.2681, utcOffset: 1 },
  { id: 'trn', nameRu: 'Турин', nameEn: 'Turin', nameUk: 'Турин', countryRu: 'Италия', region: 'eu', iata: 'TRN', lat: 45.0703, lon: 7.6869, utcOffset: 1 },
  { id: 'pmo', nameRu: 'Палермо', nameEn: 'Palermo', nameUk: 'Палермо', countryRu: 'Италия', region: 'eu', iata: 'PMO', lat: 38.1157, lon: 13.3615, utcOffset: 1 },
  { id: 'mad', nameRu: 'Мадрид', nameEn: 'Madrid', nameUk: 'Мадрид', countryRu: 'Испания', region: 'eu', iata: 'MAD', lat: 40.4168, lon: -3.7038, utcOffset: 1 },
  { id: 'bcn', nameRu: 'Барселона', nameEn: 'Barcelona', nameUk: 'Барселона', countryRu: 'Испания', region: 'eu', iata: 'BCN', lat: 41.3874, lon: 2.1686, utcOffset: 1 },
  { id: 'vlc', nameRu: 'Валенсия', nameEn: 'Valencia', nameUk: 'Валенсія', countryRu: 'Испания', region: 'eu', iata: 'VLC', lat: 39.4699, lon: -0.3763, utcOffset: 1 },
  { id: 'svq', nameRu: 'Севилья', nameEn: 'Seville', nameUk: 'Севілья', countryRu: 'Испания', region: 'eu', iata: 'SVQ', lat: 37.3891, lon: -5.9845, utcOffset: 1 },
  { id: 'bio', nameRu: 'Бильбао', nameEn: 'Bilbao', nameUk: 'Більбао', countryRu: 'Испания', region: 'eu', iata: 'BIO', lat: 43.263, lon: -2.935, utcOffset: 1 },
  { id: 'lis', nameRu: 'Лиссабон', nameEn: 'Lisbon', nameUk: 'Лісабон', countryRu: 'Португалия', region: 'eu', iata: 'LIS', lat: 38.7223, lon: -9.1393, utcOffset: 0 },
  { id: 'opo', nameRu: 'Порту', nameEn: 'Porto', nameUk: 'Порту', countryRu: 'Португалия', region: 'eu', iata: 'OPO', lat: 41.1579, lon: -8.6291, utcOffset: 0 },
  { id: 'cph', nameRu: 'Копенгаген', nameEn: 'Copenhagen', nameUk: 'Копенгаген', countryRu: 'Дания', region: 'eu', iata: 'CPH', lat: 55.6761, lon: 12.5683, utcOffset: 1 },
  { id: 'osl', nameRu: 'Осло', nameEn: 'Oslo', nameUk: 'Осло', countryRu: 'Норвегия', region: 'eu', iata: 'OSL', lat: 59.9139, lon: 10.7522, utcOffset: 1 },
  { id: 'bgo', nameRu: 'Берген', nameEn: 'Bergen', nameUk: 'Берген', countryRu: 'Норвегия', region: 'eu', iata: 'BGO', lat: 60.3913, lon: 5.3221, utcOffset: 1 },
  { id: 'sto', nameRu: 'Стокгольм', nameEn: 'Stockholm', nameUk: 'Стокгольм', countryRu: 'Швеция', region: 'eu', iata: 'ARN', lat: 59.3293, lon: 18.0686, utcOffset: 1 },
  { id: 'got', nameRu: 'Гётеборг', nameEn: 'Gothenburg', nameUk: 'Гетеборг', countryRu: 'Швеция', region: 'eu', iata: 'GOT', lat: 57.7089, lon: 11.9746, utcOffset: 1 },
  { id: 'hel', nameRu: 'Хельсинки', nameEn: 'Helsinki', nameUk: 'Гельсінкі', countryRu: 'Финляндия', region: 'eu', iata: 'HEL', lat: 60.1699, lon: 24.9384, utcOffset: 2 },
  { id: 'tll', nameRu: 'Таллин', nameEn: 'Tallinn', nameUk: 'Таллінн', countryRu: 'Эстония', region: 'eu', iata: 'TLL', lat: 59.437, lon: 24.7536, utcOffset: 2 },
  { id: 'rix', nameRu: 'Рига', nameEn: 'Riga', nameUk: 'Рига', countryRu: 'Латвия', region: 'eu', iata: 'RIX', lat: 56.9496, lon: 24.1052, utcOffset: 2 },
  { id: 'vno', nameRu: 'Вильнюс', nameEn: 'Vilnius', nameUk: 'Вільнюс', countryRu: 'Литва', region: 'eu', iata: 'VNO', lat: 54.6872, lon: 25.2797, utcOffset: 2 },
  { id: 'iev', nameRu: 'Киев', nameEn: 'Kyiv', nameUk: 'Київ', countryRu: 'Украина', region: 'eu', iata: 'IEV', lat: 50.4501, lon: 30.5234, utcOffset: 2 },
  { id: 'lwo', nameRu: 'Львов', nameEn: 'Lviv', nameUk: 'Львів', countryRu: 'Украина', region: 'eu', iata: 'LWO', lat: 49.8397, lon: 24.0297, utcOffset: 2 },
  { id: 'ods', nameRu: 'Одесса', nameEn: 'Odesa', nameUk: 'Одеса', countryRu: 'Украина', region: 'eu', iata: 'ODS', lat: 46.4825, lon: 30.7233, utcOffset: 2 },
  { id: 'hrk', nameRu: 'Харьков', nameEn: 'Kharkiv', nameUk: 'Харків', countryRu: 'Украина', region: 'eu', iata: 'HRK', lat: 49.9935, lon: 36.2304, utcOffset: 2 },
  { id: 'dnk', nameRu: 'Днепр', nameEn: 'Dnipro', nameUk: 'Дніпро', countryRu: 'Украина', region: 'eu', iata: 'DNK', lat: 48.4647, lon: 35.0462, utcOffset: 2 },
  { id: 'kiv', nameRu: 'Кишинёв', nameEn: 'Chisinau', nameUk: 'Кишинів', countryRu: 'Молдова', region: 'eu', iata: 'RMO', lat: 47.0105, lon: 28.8638, utcOffset: 2 },
  { id: 'mla', nameRu: 'Валлетта', nameEn: 'Valletta', nameUk: 'Валлетта', countryRu: 'Мальта', region: 'eu', iata: 'MLA', lat: 35.8989, lon: 14.5146, utcOffset: 1 },

  // Americas (USA, Canada, Mexico, South America)
  { id: 'nyc', nameRu: 'Нью-Йорк', nameEn: 'New York', nameUk: 'Нью-Йорк', countryRu: 'США', region: 'am', iata: 'JFK', lat: 40.7128, lon: -74.006, utcOffset: -5 },
  { id: 'bos', nameRu: 'Бостон', nameEn: 'Boston', nameUk: 'Бостон', countryRu: 'США', region: 'am', iata: 'BOS', lat: 42.3601, lon: -71.0589, utcOffset: -5 },
  { id: 'phl', nameRu: 'Филадельфия', nameEn: 'Philadelphia', nameUk: 'Філадельфія', countryRu: 'США', region: 'am', iata: 'PHL', lat: 39.9526, lon: -75.1652, utcOffset: -5 },
  { id: 'dca', nameRu: 'Вашингтон', nameEn: 'Washington', nameUk: 'Вашингтон', countryRu: 'США', region: 'am', iata: 'IAD', lat: 38.9072, lon: -77.0369, utcOffset: -5 },
  { id: 'mia', nameRu: 'Майами', nameEn: 'Miami', nameUk: 'Маямі', countryRu: 'США', region: 'am', iata: 'MIA', lat: 25.7617, lon: -80.1918, utcOffset: -5 },
  { id: 'atl', nameRu: 'Атланта', nameEn: 'Atlanta', nameUk: 'Атланта', countryRu: 'США', region: 'am', iata: 'ATL', lat: 33.749, lon: -84.388, utcOffset: -5 },
  { id: 'chi', nameRu: 'Чикаго', nameEn: 'Chicago', nameUk: 'Чикаго', countryRu: 'США', region: 'am', iata: 'ORD', lat: 41.8781, lon: -87.6298, utcOffset: -6 },
  { id: 'dtw', nameRu: 'Детройт', nameEn: 'Detroit', nameUk: 'Детройт', countryRu: 'США', region: 'am', iata: 'DTW', lat: 42.3314, lon: -83.0458, utcOffset: -5 },
  { id: 'msp', nameRu: 'Миннеаполис', nameEn: 'Minneapolis', nameUk: 'Міннеаполіс', countryRu: 'США', region: 'am', iata: 'MSP', lat: 44.9778, lon: -93.265, utcOffset: -6 },
  { id: 'stl', nameRu: 'Сент-Луис', nameEn: 'St. Louis', nameUk: 'Сент-Луїс', countryRu: 'США', region: 'am', iata: 'STL', lat: 38.627, lon: -90.1994, utcOffset: -6 },
  { id: 'msy', nameRu: 'Новый Орлеан', nameEn: 'New Orleans', nameUk: 'Новий Орлеан', countryRu: 'США', region: 'am', iata: 'MSY', lat: 29.9511, lon: -90.0715, utcOffset: -6 },
  { id: 'dfw', nameRu: 'Даллас', nameEn: 'Dallas', nameUk: 'Даллас', countryRu: 'США', region: 'am', iata: 'DFW', lat: 32.7767, lon: -96.797, utcOffset: -6 },
  { id: 'iah', nameRu: 'Хьюстон', nameEn: 'Houston', nameUk: 'Хʼюстон', countryRu: 'США', region: 'am', iata: 'IAH', lat: 29.7604, lon: -95.3698, utcOffset: -6 },
  { id: 'aus', nameRu: 'Остин', nameEn: 'Austin', nameUk: 'Остін', countryRu: 'США', region: 'am', iata: 'AUS', lat: 30.2672, lon: -97.7431, utcOffset: -6 },
  { id: 'den', nameRu: 'Денвер', nameEn: 'Denver', nameUk: 'Денвер', countryRu: 'США', region: 'am', iata: 'DEN', lat: 39.7392, lon: -104.9903, utcOffset: -7 },
  { id: 'phx', nameRu: 'Финикс', nameEn: 'Phoenix', nameUk: 'Фінікс', countryRu: 'США', region: 'am', iata: 'PHX', lat: 33.4484, lon: -112.074, utcOffset: -7 },
  { id: 'slc', nameRu: 'Солт-Лейк-Сити', nameEn: 'Salt Lake City', nameUk: 'Солт-Лейк-Сіті', countryRu: 'США', region: 'am', iata: 'SLC', lat: 40.7608, lon: -111.891, utcOffset: -7 },
  { id: 'las', nameRu: 'Лас-Вегас', nameEn: 'Las Vegas', nameUk: 'Лас-Вегас', countryRu: 'США', region: 'am', iata: 'LAS', lat: 36.1699, lon: -115.1398, utcOffset: -8 },
  { id: 'lax', nameRu: 'Лос-Анджелес', nameEn: 'Los Angeles', nameUk: 'Лос-Анджелес', countryRu: 'США', region: 'am', iata: 'LAX', lat: 34.0522, lon: -118.2437, utcOffset: -8 },
  { id: 'san', nameRu: 'Сан-Диего', nameEn: 'San Diego', nameUk: 'Сан-Дієго', countryRu: 'США', region: 'am', iata: 'SAN', lat: 32.7157, lon: -117.1611, utcOffset: -8 },
  { id: 'sfo', nameRu: 'Сан-Франциско', nameEn: 'San Francisco', nameUk: 'Сан-Франциско', countryRu: 'США', region: 'am', iata: 'SFO', lat: 37.7749, lon: -122.4194, utcOffset: -8 },
  { id: 'pdx', nameRu: 'Портленд', nameEn: 'Portland', nameUk: 'Портленд', countryRu: 'США', region: 'am', iata: 'PDX', lat: 45.5152, lon: -122.6784, utcOffset: -8 },
  { id: 'sea', nameRu: 'Сиэтл', nameEn: 'Seattle', nameUk: 'Сіетл', countryRu: 'США', region: 'am', iata: 'SEA', lat: 47.6062, lon: -122.3321, utcOffset: -8 },
  { id: 'anc', nameRu: 'Анкоридж', nameEn: 'Anchorage', nameUk: 'Анкоридж', countryRu: 'США', region: 'am', iata: 'ANC', lat: 61.2181, lon: -149.9003, utcOffset: -9 },
  { id: 'hnl', nameRu: 'Гонолулу', nameEn: 'Honolulu', nameUk: 'Гонолулу', countryRu: 'США', region: 'am', iata: 'HNL', lat: 21.3069, lon: -157.8583, utcOffset: -10 },
  { id: 'tor', nameRu: 'Торонто', nameEn: 'Toronto', nameUk: 'Торонто', countryRu: 'Канада', region: 'am', iata: 'YYZ', lat: 43.6532, lon: -79.3832, utcOffset: -5 },
  { id: 'yul', nameRu: 'Монреаль', nameEn: 'Montreal', nameUk: 'Монреаль', countryRu: 'Канада', region: 'am', iata: 'YUL', lat: 45.5017, lon: -73.5673, utcOffset: -5 },
  { id: 'yow', nameRu: 'Оттава', nameEn: 'Ottawa', nameUk: 'Оттава', countryRu: 'Канада', region: 'am', iata: 'YOW', lat: 45.4215, lon: -75.6972, utcOffset: -5 },
  { id: 'yyc', nameRu: 'Калгари', nameEn: 'Calgary', nameUk: 'Калгарі', countryRu: 'Канада', region: 'am', iata: 'YYC', lat: 51.0447, lon: -114.0719, utcOffset: -7 },
  { id: 'yvr', nameRu: 'Ванкувер', nameEn: 'Vancouver', nameUk: 'Ванкувер', countryRu: 'Канада', region: 'am', iata: 'YVR', lat: 49.2827, lon: -123.1207, utcOffset: -8 },
  { id: 'mex', nameRu: 'Мехико', nameEn: 'Mexico City', nameUk: 'Мехіко', countryRu: 'Мексика', region: 'am', iata: 'MEX', lat: 19.4326, lon: -99.1332, utcOffset: -6 },
  { id: 'gdl', nameRu: 'Гвадалахара', nameEn: 'Guadalajara', nameUk: 'Гвадалахара', countryRu: 'Мексика', region: 'am', iata: 'GDL', lat: 20.6597, lon: -103.3496, utcOffset: -6 },
  { id: 'mty', nameRu: 'Монтеррей', nameEn: 'Monterrey', nameUk: 'Монтеррей', countryRu: 'Мексика', region: 'am', iata: 'MTY', lat: 25.6866, lon: -100.3161, utcOffset: -6 },
  { id: 'bog', nameRu: 'Богота', nameEn: 'Bogota', nameUk: 'Богота', countryRu: 'Колумбия', region: 'am', iata: 'BOG', lat: 4.711, lon: -74.0721, utcOffset: -5 },
  { id: 'lim', nameRu: 'Лима', nameEn: 'Lima', nameUk: 'Ліма', countryRu: 'Перу', region: 'am', iata: 'LIM', lat: -12.0464, lon: -77.0428, utcOffset: -5 },
  { id: 'scl', nameRu: 'Сантьяго', nameEn: 'Santiago', nameUk: 'Сантьяго', countryRu: 'Чили', region: 'am', iata: 'SCL', lat: -33.4489, lon: -70.6693, utcOffset: -4 },
  { id: 'bue', nameRu: 'Буэнос-Айрес', nameEn: 'Buenos Aires', nameUk: 'Буенос-Айрес', countryRu: 'Аргентина', region: 'am', iata: 'EZE', lat: -34.6037, lon: -58.3816, utcOffset: -3 },
  { id: 'rio', nameRu: 'Рио-де-Жанейро', nameEn: 'Rio de Janeiro', nameUk: 'Ріо-де-Жанейро', countryRu: 'Бразилия', region: 'am', iata: 'GIG', lat: -22.9068, lon: -43.1729, utcOffset: -3 },
  { id: 'gru', nameRu: 'Сан-Паулу', nameEn: 'Sao Paulo', nameUk: 'Сан-Паулу', countryRu: 'Бразилия', region: 'am', iata: 'GRU', lat: -23.5505, lon: -46.6333, utcOffset: -3 },
  { id: 'mvd', nameRu: 'Монтевидео', nameEn: 'Montevideo', nameUk: 'Монтевідео', countryRu: 'Уругвай', region: 'am', iata: 'MVD', lat: -34.9011, lon: -56.1645, utcOffset: -3 },
  { id: 'pty', nameRu: 'Панама', nameEn: 'Panama City', nameUk: 'Панама', countryRu: 'Панама', region: 'am', iata: 'PTY', lat: 8.9824, lon: -79.5199, utcOffset: -5 },
];

export function searchCities(query: string, limit = 12): CityRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return WORLD_CITIES.slice(0, limit);
  return WORLD_CITIES.filter(
    (c) =>
      c.nameRu.toLowerCase().includes(q) ||
      c.nameEn.toLowerCase().includes(q) ||
      c.nameUk.toLowerCase().includes(q) ||
      c.countryRu.toLowerCase().includes(q) ||
      c.iata.toLowerCase().includes(q),
  ).slice(0, limit);
}

export function findCityById(id: string): CityRecord | undefined {
  return WORLD_CITIES.find((c) => c.id === id);
}

/**
 * Resolve a city mention in arbitrary text, including Russian inflected forms
 * (e.g. "Базеле", "Берна", "Милане", "Филадельфии", "Цюрихе", "Чикаго").
 */
export function findCityInText(text: string): CityRecord | undefined {
  const clean = text.trim().toLowerCase().replaceAll('ё', 'е');
  if (!clean) return undefined;

  // 1. Exact IATA, Russian, English, or Ukrainian match
  for (const c of WORLD_CITIES) {
    const ru = c.nameRu.toLowerCase().replaceAll('ё', 'е');
    const en = c.nameEn.toLowerCase();
    const uk = c.nameUk.toLowerCase();
    if (clean === ru || clean === en || clean === uk || clean === c.iata.toLowerCase()) {
      return c;
    }
  }

  // 2. Substring match on nominative names (longest first)
  const sorted = [...WORLD_CITIES].sort((a, b) => b.nameRu.length - a.nameRu.length);
  for (const c of sorted) {
    const ru = c.nameRu.toLowerCase().replaceAll('ё', 'е');
    const en = c.nameEn.toLowerCase();
    if ((ru.length >= 4 && clean.includes(ru)) || (en.length >= 4 && clean.includes(en))) {
      return c;
    }
  }

  // 3. Stem match for inflected Russian city names
  const words = clean.split(/[^a-zа-я0-9\-]+/).filter((w) => w.length >= 4);
  for (const word of words) {
    for (const c of sorted) {
      const ru = c.nameRu.toLowerCase().replaceAll('ё', 'е');
      if (ru.length < 4) continue;
      // Strip common Russian noun endings to get a safe stem
      const stem =
        ru.length >= 7
          ? ru.slice(0, ru.length - 2)
          : ru.length >= 5
            ? ru.slice(0, ru.length - 1)
            : ru;
      if (word.startsWith(stem) && Math.abs(word.length - ru.length) <= 3) {
        return c;
      }
      if (ru.endsWith('ия') && word.startsWith(ru.slice(0, -1))) {
        return c;
      }
      if (ru.endsWith('а') || ru.endsWith('ь') || ru.endsWith('й')) {
        if (word.startsWith(ru.slice(0, -1)) && Math.abs(word.length - ru.length) <= 2) {
          return c;
        }
      }
    }
  }

  return undefined;
}

