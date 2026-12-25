export interface CityRecord {
  id: string;
  nameRu: string;
  nameEn: string;
  nameUk: string;
  countryRu: string;
  iata: string;
  lat: number;
  lon: number;
  utcOffset: number;
}

export const WORLD_CITIES: CityRecord[] = [
  // Russia
  { id: 'mow', nameRu: 'Москва', nameEn: 'Moscow', nameUk: 'Москва', countryRu: 'Россия', iata: 'SVO', lat: 55.7558, lon: 37.6173, utcOffset: 3 },
  { id: 'led', nameRu: 'Санкт-Петербург', nameEn: 'Saint Petersburg', nameUk: 'Санкт-Петербург', countryRu: 'Россия', iata: 'LED', lat: 59.9311, lon: 30.3609, utcOffset: 3 },
  { id: 'mmk', nameRu: 'Мурманск', nameEn: 'Murmansk', nameUk: 'Мурманськ', countryRu: 'Россия', iata: 'MMK', lat: 68.9585, lon: 33.0827, utcOffset: 3 },
  { id: 'arh', nameRu: 'Архангельск', nameEn: 'Arkhangelsk', nameUk: 'Архангельськ', countryRu: 'Россия', iata: 'ARH', lat: 64.5399, lon: 40.5152, utcOffset: 3 },
  { id: 'kgd', nameRu: 'Калининград', nameEn: 'Kaliningrad', nameUk: 'Калінінград', countryRu: 'Россия', iata: 'KGD', lat: 54.7104, lon: 20.4522, utcOffset: 2 },
  { id: 'kzn', nameRu: 'Казань', nameEn: 'Kazan', nameUk: 'Казань', countryRu: 'Россия', iata: 'KZN', lat: 55.7961, lon: 49.1064, utcOffset: 3 },
  { id: 'goj', nameRu: 'Нижний Новгород', nameEn: 'Nizhny Novgorod', nameUk: 'Нижній Новгород', countryRu: 'Россия', iata: 'GOJ', lat: 56.2965, lon: 43.9361, utcOffset: 3 },
  { id: 'kuf', nameRu: 'Самара', nameEn: 'Samara', nameUk: 'Самара', countryRu: 'Россия', iata: 'KUF', lat: 53.1959, lon: 50.1002, utcOffset: 4 },
  { id: 'svx', nameRu: 'Екатеринбург', nameEn: 'Yekaterinburg', nameUk: 'Єкатеринбург', countryRu: 'Россия', iata: 'SVX', lat: 56.8389, lon: 60.6057, utcOffset: 5 },
  { id: 'cek', nameRu: 'Челябинск', nameEn: 'Chelyabinsk', nameUk: 'Челябінськ', countryRu: 'Россия', iata: 'CEK', lat: 55.1644, lon: 61.4368, utcOffset: 5 },
  { id: 'ovb', nameRu: 'Новосибирск', nameEn: 'Novosibirsk', nameUk: 'Новосибірськ', countryRu: 'Россия', iata: 'OVB', lat: 55.0084, lon: 82.9357, utcOffset: 7 },
  { id: 'kja', nameRu: 'Красноярск', nameEn: 'Krasnoyarsk', nameUk: 'Красноярськ', countryRu: 'Россия', iata: 'KJA', lat: 56.0153, lon: 92.8932, utcOffset: 7 },
  { id: 'ikt', nameRu: 'Иркутск', nameEn: 'Irkutsk', nameUk: 'Іркутськ', countryRu: 'Россия', iata: 'IKT', lat: 52.2869, lon: 104.305, utcOffset: 8 },
  { id: 'vvo', nameRu: 'Владивосток', nameEn: 'Vladivostok', nameUk: 'Владивосток', countryRu: 'Россия', iata: 'VVO', lat: 43.1155, lon: 131.8855, utcOffset: 10 },
  { id: 'khv', nameRu: 'Хабаровск', nameEn: 'Khabarovsk', nameUk: 'Хабаровськ', countryRu: 'Россия', iata: 'KHV', lat: 48.4827, lon: 135.0838, utcOffset: 10 },
  { id: 'oms', nameRu: 'Омск', nameEn: 'Omsk', nameUk: 'Омськ', countryRu: 'Россия', iata: 'OMS', lat: 54.9885, lon: 73.3242, utcOffset: 6 },
  { id: 'pee', nameRu: 'Пермь', nameEn: 'Perm', nameUk: 'Перм', countryRu: 'Россия', iata: 'PEE', lat: 58.0105, lon: 56.2502, utcOffset: 5 },
  { id: 'ufa', nameRu: 'Уфа', nameEn: 'Ufa', nameUk: 'Уфа', countryRu: 'Россия', iata: 'UFA', lat: 54.7388, lon: 55.9721, utcOffset: 5 },
  { id: 'vog', nameRu: 'Волгоград', nameEn: 'Volgograd', nameUk: 'Волгоград', countryRu: 'Россия', iata: 'VOG', lat: 48.708, lon: 44.5133, utcOffset: 3 },
  { id: 'aer', nameRu: 'Сочи', nameEn: 'Sochi', nameUk: 'Сочі', countryRu: 'Россия', iata: 'AER', lat: 43.6028, lon: 39.7342, utcOffset: 3 },
  { id: 'krr', nameRu: 'Краснодар', nameEn: 'Krasnodar', nameUk: 'Краснодар', countryRu: 'Россия', iata: 'KRR', lat: 45.0355, lon: 38.9753, utcOffset: 3 },
  { id: 'rov', nameRu: 'Ростов-на-Дону', nameEn: 'Rostov-on-Don', nameUk: 'Ростов-на-Дону', countryRu: 'Россия', iata: 'ROV', lat: 47.2357, lon: 39.7015, utcOffset: 3 },
  { id: 'asf', nameRu: 'Астрахань', nameEn: 'Astrakhan', nameUk: 'Астрахань', countryRu: 'Россия', iata: 'ASF', lat: 46.3497, lon: 48.0408, utcOffset: 4 },
  { id: 'tof', nameRu: 'Томск', nameEn: 'Tomsk', nameUk: 'Томськ', countryRu: 'Россия', iata: 'TOF', lat: 56.4846, lon: 84.9476, utcOffset: 7 },
  { id: 'tjm', nameRu: 'Тюмень', nameEn: 'Tyumen', nameUk: 'Тюмень', countryRu: 'Россия', iata: 'TJM', lat: 57.1522, lon: 65.5272, utcOffset: 5 },
  { id: 'vko', nameRu: 'Воронеж', nameEn: 'Voronezh', nameUk: 'Воронеж', countryRu: 'Россия', iata: 'VOZ', lat: 51.672, lon: 39.1843, utcOffset: 3 },
  { id: 'yar', nameRu: 'Ярославль', nameEn: 'Yaroslavl', nameUk: 'Ярославль', countryRu: 'Россия', iata: 'IAR', lat: 57.6261, lon: 39.8845, utcOffset: 3 },
  { id: 'tul', nameRu: 'Тула', nameEn: 'Tula', nameUk: 'Тула', countryRu: 'Россия', iata: 'TYA', lat: 54.1961, lon: 37.6182, utcOffset: 3 },
  { id: 'smol', nameRu: 'Смоленск', nameEn: 'Smolensk', nameUk: 'Смоленськ', countryRu: 'Россия', iata: 'LNX', lat: 54.7826, lon: 32.0453, utcOffset: 3 },
  { id: 'pskv', nameRu: 'Псков', nameEn: 'Pskov', nameUk: 'Псков', countryRu: 'Россия', iata: 'PKV', lat: 57.8136, lon: 28.3496, utcOffset: 3 },
  { id: 'ptz', nameRu: 'Петрозаводск', nameEn: 'Petrozavodsk', nameUk: 'Петрозаводськ', countryRu: 'Россия', iata: 'PES', lat: 61.7849, lon: 34.3469, utcOffset: 3 },
  { id: 'yks', nameRu: 'Якутск', nameEn: 'Yakutsk', nameUk: 'Якутськ', countryRu: 'Россия', iata: 'YKS', lat: 62.0355, lon: 129.6755, utcOffset: 9 },
  { id: 'gdx', nameRu: 'Магадан', nameEn: 'Magadan', nameUk: 'Магадан', countryRu: 'Россия', iata: 'GDX', lat: 59.5612, lon: 150.8301, utcOffset: 11 },
  { id: 'pkc', nameRu: 'Петропавловск-Камчатский', nameEn: 'Petropavlovsk-Kamchatsky', nameUk: 'Петропавловськ-Камчатський', countryRu: 'Россия', iata: 'PKC', lat: 53.0452, lon: 158.6483, utcOffset: 12 },
  { id: 'uud', nameRu: 'Улан-Удэ', nameEn: 'Ulan-Ude', nameUk: 'Улан-Уде', countryRu: 'Россия', iata: 'UUD', lat: 51.8335, lon: 107.5841, utcOffset: 8 },
  { id: 'ren', nameRu: 'Оренбург', nameEn: 'Orenburg', nameUk: 'Оренбург', countryRu: 'Россия', iata: 'REN', lat: 51.7682, lon: 55.097, utcOffset: 5 },
  { id: 'nsk', nameRu: 'Норильск', nameEn: 'Norilsk', nameUk: 'Норильськ', countryRu: 'Россия', iata: 'NSK', lat: 69.3558, lon: 88.1893, utcOffset: 7 },
  { id: 'vgd', nameRu: 'Вологда', nameEn: 'Vologda', nameUk: 'Вологда', countryRu: 'Россия', iata: 'VGD', lat: 59.2239, lon: 39.884, utcOffset: 3 },
  { id: 'nvn', nameRu: 'Великий Новгород', nameEn: 'Veliky Novgorod', nameUk: 'Великий Новгород', countryRu: 'Россия', iata: 'NVR', lat: 58.5215, lon: 31.2755, utcOffset: 3 },
  { id: 'kld', nameRu: 'Тверь', nameEn: 'Tver', nameUk: 'Твер', countryRu: 'Россия', iata: 'KLD', lat: 56.8587, lon: 35.9176, utcOffset: 3 },
  { id: 'kurs', nameRu: 'Курск', nameEn: 'Kursk', nameUk: 'Курськ', countryRu: 'Россия', iata: 'URS', lat: 51.7373, lon: 36.1874, utcOffset: 3 },
  { id: 'orel', nameRu: 'Орёл', nameEn: 'Oryol', nameUk: 'Орел', countryRu: 'Россия', iata: 'OEL', lat: 52.9651, lon: 36.0785, utcOffset: 3 },
  { id: 'rzn', nameRu: 'Рязань', nameEn: 'Ryazan', nameUk: 'Рязань', countryRu: 'Россия', iata: 'RZN', lat: 54.6269, lon: 39.6916, utcOffset: 3 },
  { id: 'srt', nameRu: 'Саратов', nameEn: 'Saratov', nameUk: 'Саратов', countryRu: 'Россия', iata: 'GSV', lat: 51.5336, lon: 46.0343, utcOffset: 4 },
  { id: 'bax', nameRu: 'Барнаул', nameEn: 'Barnaul', nameUk: 'Барнаул', countryRu: 'Россия', iata: 'BAX', lat: 53.3479, lon: 83.7798, utcOffset: 7 },
  { id: 'kej', nameRu: 'Кемерово', nameEn: 'Kemerovo', nameUk: 'Кемерово', countryRu: 'Россия', iata: 'KEJ', lat: 55.3547, lon: 86.0873, utcOffset: 7 },
  { id: 'hta', nameRu: 'Чита', nameEn: 'Chita', nameUk: 'Чита', countryRu: 'Россия', iata: 'HTA', lat: 52.0336, lon: 113.501, utcOffset: 9 },

  // Ukraine, Belarus, Baltics, Caucasus, Central Asia
  { id: 'iev', nameRu: 'Киев', nameEn: 'Kyiv', nameUk: 'Київ', countryRu: 'Украина', iata: 'IEV', lat: 50.4501, lon: 30.5234, utcOffset: 2 },
  { id: 'lwo', nameRu: 'Львов', nameEn: 'Lviv', nameUk: 'Львів', countryRu: 'Украина', iata: 'LWO', lat: 49.8397, lon: 24.0297, utcOffset: 2 },
  { id: 'ods', nameRu: 'Одесса', nameEn: 'Odesa', nameUk: 'Одеса', countryRu: 'Украина', iata: 'ODS', lat: 46.4825, lon: 30.7233, utcOffset: 2 },
  { id: 'hrk', nameRu: 'Харьков', nameEn: 'Kharkiv', nameUk: 'Харків', countryRu: 'Украина', iata: 'HRK', lat: 49.9935, lon: 36.2304, utcOffset: 2 },
  { id: 'msq', nameRu: 'Минск', nameEn: 'Minsk', nameUk: 'Мінськ', countryRu: 'Беларусь', iata: 'MSQ', lat: 53.9006, lon: 27.559, utcOffset: 3 },
  { id: 'tll', nameRu: 'Таллин', nameEn: 'Tallinn', nameUk: 'Таллінн', countryRu: 'Эстония', iata: 'TLL', lat: 59.437, lon: 24.7536, utcOffset: 2 },
  { id: 'rix', nameRu: 'Рига', nameEn: 'Riga', nameUk: 'Рига', countryRu: 'Латвия', iata: 'RIX', lat: 56.9496, lon: 24.1052, utcOffset: 2 },
  { id: 'vno', nameRu: 'Вильнюс', nameEn: 'Vilnius', nameUk: 'Вільнюс', countryRu: 'Литва', iata: 'VNO', lat: 54.6872, lon: 25.2797, utcOffset: 2 },
  { id: 'tbs', nameRu: 'Тбилиси', nameEn: 'Tbilisi', nameUk: 'Тбілісі', countryRu: 'Грузия', iata: 'TBS', lat: 41.7151, lon: 44.8271, utcOffset: 4 },
  { id: 'evn', nameRu: 'Ереван', nameEn: 'Yerevan', nameUk: 'Єреван', countryRu: 'Армения', iata: 'EVN', lat: 40.1792, lon: 44.4991, utcOffset: 4 },
  { id: 'gyd', nameRu: 'Баку', nameEn: 'Baku', nameUk: 'Баку', countryRu: 'Азербайджан', iata: 'GYD', lat: 40.4093, lon: 49.8671, utcOffset: 4 },
  { id: 'ala', nameRu: 'Алматы', nameEn: 'Almaty', nameUk: 'Алмати', countryRu: 'Казахстан', iata: 'ALA', lat: 43.222, lon: 76.8512, utcOffset: 5 },
  { id: 'nqz', nameRu: 'Астана', nameEn: 'Astana', nameUk: 'Астана', countryRu: 'Казахстан', iata: 'NQZ', lat: 51.1694, lon: 71.4491, utcOffset: 5 },
  { id: 'tas', nameRu: 'Ташкент', nameEn: 'Tashkent', nameUk: 'Ташкент', countryRu: 'Узбекистан', iata: 'TAS', lat: 41.2995, lon: 69.2401, utcOffset: 5 },

  // Europe
  { id: 'hel', nameRu: 'Хельсинки', nameEn: 'Helsinki', nameUk: 'Гельсінкі', countryRu: 'Финляндия', iata: 'HEL', lat: 60.1699, lon: 24.9384, utcOffset: 2 },
  { id: 'sto', nameRu: 'Стокгольм', nameEn: 'Stockholm', nameUk: 'Стокгольм', countryRu: 'Швеция', iata: 'ARN', lat: 59.3293, lon: 18.0686, utcOffset: 1 },
  { id: 'osl', nameRu: 'Осло', nameEn: 'Oslo', nameUk: 'Осло', countryRu: 'Норвегия', iata: 'OSL', lat: 59.9139, lon: 10.7522, utcOffset: 1 },
  { id: 'cph', nameRu: 'Копенгаген', nameEn: 'Copenhagen', nameUk: 'Копенгаген', countryRu: 'Дания', iata: 'CPH', lat: 55.6761, lon: 12.5683, utcOffset: 1 },
  { id: 'rek', nameRu: 'Рейкьявик', nameEn: 'Reykjavik', nameUk: 'Рейкʼявік', countryRu: 'Исландия', iata: 'KEF', lat: 64.1466, lon: -21.9426, utcOffset: 0 },
  { id: 'lon', nameRu: 'Лондон', nameEn: 'London', nameUk: 'Лондон', countryRu: 'Великобритания', iata: 'LHR', lat: 51.5074, lon: -0.1278, utcOffset: 0 },
  { id: 'dub', nameRu: 'Дублин', nameEn: 'Dublin', nameUk: 'Дублін', countryRu: 'Ирландия', iata: 'DUB', lat: 53.3498, lon: -6.2603, utcOffset: 0 },
  { id: 'par', nameRu: 'Париж', nameEn: 'Paris', nameUk: 'Париж', countryRu: 'Франция', iata: 'CDG', lat: 48.8566, lon: 2.3522, utcOffset: 1 },
  { id: 'ams', nameRu: 'Амстердам', nameEn: 'Amsterdam', nameUk: 'Амстердам', countryRu: 'Нидерланды', iata: 'AMS', lat: 52.3676, lon: 4.9041, utcOffset: 1 },
  { id: 'bru', nameRu: 'Брюссель', nameEn: 'Brussels', nameUk: 'Брюссель', countryRu: 'Бельгия', iata: 'BRU', lat: 50.8503, lon: 4.3517, utcOffset: 1 },
  { id: 'ber', nameRu: 'Берлин', nameEn: 'Berlin', nameUk: 'Берлін', countryRu: 'Германия', iata: 'BER', lat: 52.52, lon: 13.405, utcOffset: 1 },
  { id: 'ham', nameRu: 'Гамбург', nameEn: 'Hamburg', nameUk: 'Гамбург', countryRu: 'Германия', iata: 'HAM', lat: 53.5511, lon: 9.9937, utcOffset: 1 },
  { id: 'muc', nameRu: 'Мюнхен', nameEn: 'Munich', nameUk: 'Мюнхен', countryRu: 'Германия', iata: 'MUC', lat: 48.1351, lon: 11.582, utcOffset: 1 },
  { id: 'waw', nameRu: 'Варшава', nameEn: 'Warsaw', nameUk: 'Варшава', countryRu: 'Польша', iata: 'WAW', lat: 52.2297, lon: 21.0122, utcOffset: 1 },
  { id: 'krk', nameRu: 'Краков', nameEn: 'Krakow', nameUk: 'Краків', countryRu: 'Польша', iata: 'KRK', lat: 50.0647, lon: 19.945, utcOffset: 1 },
  { id: 'prg', nameRu: 'Прага', nameEn: 'Prague', nameUk: 'Прага', countryRu: 'Чехия', iata: 'PRG', lat: 50.0755, lon: 14.4378, utcOffset: 1 },
  { id: 'vie', nameRu: 'Вена', nameEn: 'Vienna', nameUk: 'Відень', countryRu: 'Австрия', iata: 'VIE', lat: 48.2082, lon: 16.3738, utcOffset: 1 },
  { id: 'bud', nameRu: 'Будапешт', nameEn: 'Budapest', nameUk: 'Будапешт', countryRu: 'Венгрия', iata: 'BUD', lat: 47.4979, lon: 19.0402, utcOffset: 1 },
  { id: 'otp', nameRu: 'Бухарест', nameEn: 'Bucharest', nameUk: 'Бухарест', countryRu: 'Румыния', iata: 'OTP', lat: 44.4268, lon: 26.1025, utcOffset: 2 },
  { id: 'sof', nameRu: 'София', nameEn: 'Sofia', nameUk: 'Софія', countryRu: 'Болгария', iata: 'SOF', lat: 42.6977, lon: 23.3219, utcOffset: 2 },
  { id: 'beg', nameRu: 'Белград', nameEn: 'Belgrade', nameUk: 'Белград', countryRu: 'Сербия', iata: 'BEG', lat: 44.7866, lon: 20.4489, utcOffset: 1 },
  { id: 'zrh', nameRu: 'Цюрих', nameEn: 'Zurich', nameUk: 'Цюрих', countryRu: 'Швейцария', iata: 'ZRH', lat: 47.3769, lon: 8.5417, utcOffset: 1 },
  { id: 'gva', nameRu: 'Женева', nameEn: 'Geneva', nameUk: 'Женева', countryRu: 'Швейцария', iata: 'GVA', lat: 46.2044, lon: 6.1432, utcOffset: 1 },
  { id: 'mil', nameRu: 'Милан', nameEn: 'Milan', nameUk: 'Мілан', countryRu: 'Италия', iata: 'MXP', lat: 45.4642, lon: 9.19, utcOffset: 1 },
  { id: 'rom', nameRu: 'Рим', nameEn: 'Rome', nameUk: 'Рим', countryRu: 'Италия', iata: 'FCO', lat: 41.9028, lon: 12.4964, utcOffset: 1 },
  { id: 'mad', nameRu: 'Мадрид', nameEn: 'Madrid', nameUk: 'Мадрид', countryRu: 'Испания', iata: 'MAD', lat: 40.4168, lon: -3.7038, utcOffset: 1 },
  { id: 'bcn', nameRu: 'Барселона', nameEn: 'Barcelona', nameUk: 'Барселона', countryRu: 'Испания', iata: 'BCN', lat: 41.3874, lon: 2.1686, utcOffset: 1 },
  { id: 'lis', nameRu: 'Лиссабон', nameEn: 'Lisbon', nameUk: 'Лісабон', countryRu: 'Португалия', iata: 'LIS', lat: 38.7223, lon: -9.1393, utcOffset: 0 },
  { id: 'ath', nameRu: 'Афины', nameEn: 'Athens', nameUk: 'Афіни', countryRu: 'Греция', iata: 'ATH', lat: 37.9838, lon: 23.7275, utcOffset: 2 },
  { id: 'ist', nameRu: 'Стамбул', nameEn: 'Istanbul', nameUk: 'Стамбул', countryRu: 'Турция', iata: 'IST', lat: 41.0082, lon: 28.9784, utcOffset: 3 },
  { id: 'ank', nameRu: 'Анкара', nameEn: 'Ankara', nameUk: 'Анкара', countryRu: 'Турция', iata: 'ESB', lat: 39.9334, lon: 32.8597, utcOffset: 3 },

  // Asia & Middle East
  { id: 'cai', nameRu: 'Каир', nameEn: 'Cairo', nameUk: 'Каїр', countryRu: 'Египет', iata: 'CAI', lat: 30.0444, lon: 31.2357, utcOffset: 2 },
  { id: 'dxb', nameRu: 'Дубай', nameEn: 'Dubai', nameUk: 'Дубай', countryRu: 'ОАЭ', iata: 'DXB', lat: 25.2048, lon: 55.2708, utcOffset: 4 },
  { id: 'thr', nameRu: 'Тегеран', nameEn: 'Tehran', nameUk: 'Тегеран', countryRu: 'Иран', iata: 'IKA', lat: 35.6892, lon: 51.389, utcOffset: 3.5 },
  { id: 'del', nameRu: 'Нью-Дели', nameEn: 'New Delhi', nameUk: 'Нью-Делі', countryRu: 'Индия', iata: 'DEL', lat: 28.6139, lon: 77.209, utcOffset: 5.5 },
  { id: 'bom', nameRu: 'Мумбаи', nameEn: 'Mumbai', nameUk: 'Мумбаї', countryRu: 'Индия', iata: 'BOM', lat: 19.076, lon: 72.8777, utcOffset: 5.5 },
  { id: 'bkk', nameRu: 'Бангкок', nameEn: 'Bangkok', nameUk: 'Бангкок', countryRu: 'Таиланд', iata: 'BKK', lat: 13.7563, lon: 100.5018, utcOffset: 7 },
  { id: 'sin', nameRu: 'Сингапур', nameEn: 'Singapore', nameUk: 'Сінгапур', countryRu: 'Сингапур', iata: 'SIN', lat: 1.3521, lon: 103.8198, utcOffset: 8 },
  { id: 'pek', nameRu: 'Пекин', nameEn: 'Beijing', nameUk: 'Пекін', countryRu: 'Китай', iata: 'PEK', lat: 39.9042, lon: 116.4074, utcOffset: 8 },
  { id: 'sha', nameRu: 'Шанхай', nameEn: 'Shanghai', nameUk: 'Шанхай', countryRu: 'Китай', iata: 'PVG', lat: 31.2304, lon: 121.4737, utcOffset: 8 },
  { id: 'hkg', nameRu: 'Гонконг', nameEn: 'Hong Kong', nameUk: 'Гонконг', countryRu: 'Китай', iata: 'HKG', lat: 22.3193, lon: 114.1694, utcOffset: 8 },
  { id: 'sel', nameRu: 'Сеул', nameEn: 'Seoul', nameUk: 'Сеул', countryRu: 'Южная Корея', iata: 'ICN', lat: 37.5665, lon: 126.978, utcOffset: 9 },
  { id: 'tyo', nameRu: 'Токио', nameEn: 'Tokyo', nameUk: 'Токіо', countryRu: 'Япония', iata: 'HND', lat: 35.6762, lon: 139.6503, utcOffset: 9 },
  { id: 'osa', nameRu: 'Осака', nameEn: 'Osaka', nameUk: 'Осака', countryRu: 'Япония', iata: 'KIX', lat: 34.6937, lon: 135.5023, utcOffset: 9 },
  { id: 'mnl', nameRu: 'Манила', nameEn: 'Manila', nameUk: 'Маніла', countryRu: 'Филиппины', iata: 'MNL', lat: 14.5995, lon: 120.9842, utcOffset: 8 },
  { id: 'jkt', nameRu: 'Джакарта', nameEn: 'Jakarta', nameUk: 'Джакарта', countryRu: 'Индонезия', iata: 'CGK', lat: -6.2088, lon: 106.8456, utcOffset: 7 },
  { id: 'uln', nameRu: 'Улан-Батор', nameEn: 'Ulaanbaatar', nameUk: 'Улан-Батор', countryRu: 'Монголия', iata: 'UBN', lat: 47.8864, lon: 106.9057, utcOffset: 8 },

  // Americas, Africa, Oceania
  { id: 'nyc', nameRu: 'Нью-Йорк', nameEn: 'New York', nameUk: 'Нью-Йорк', countryRu: 'США', iata: 'JFK', lat: 40.7128, lon: -74.006, utcOffset: -5 },
  { id: 'bos', nameRu: 'Бостон', nameEn: 'Boston', nameUk: 'Бостон', countryRu: 'США', iata: 'BOS', lat: 42.3601, lon: -71.0589, utcOffset: -5 },
  { id: 'chi', nameRu: 'Чикаго', nameEn: 'Chicago', nameUk: 'Чикаго', countryRu: 'США', iata: 'ORD', lat: 41.8781, lon: -87.6298, utcOffset: -6 },
  { id: 'lax', nameRu: 'Лос-Анджелес', nameEn: 'Los Angeles', nameUk: 'Лос-Анджелес', countryRu: 'США', iata: 'LAX', lat: 34.0522, lon: -118.2437, utcOffset: -8 },
  { id: 'sea', nameRu: 'Сиэтл', nameEn: 'Seattle', nameUk: 'Сіетл', countryRu: 'США', iata: 'SEA', lat: 47.6062, lon: -122.3321, utcOffset: -8 },
  { id: 'mia', nameRu: 'Майами', nameEn: 'Miami', nameUk: 'Маямі', countryRu: 'США', iata: 'MIA', lat: 25.7617, lon: -80.1918, utcOffset: -5 },
  { id: 'tor', nameRu: 'Торонто', nameEn: 'Toronto', nameUk: 'Торонто', countryRu: 'Канада', iata: 'YYZ', lat: 43.6532, lon: -79.3832, utcOffset: -5 },
  { id: 'yvr', nameRu: 'Ванкувер', nameEn: 'Vancouver', nameUk: 'Ванкувер', countryRu: 'Канада', iata: 'YVR', lat: 49.2827, lon: -123.1207, utcOffset: -8 },
  { id: 'mex', nameRu: 'Мехико', nameEn: 'Mexico City', nameUk: 'Мехіко', countryRu: 'Мексика', iata: 'MEX', lat: 19.4326, lon: -99.1332, utcOffset: -6 },
  { id: 'bog', nameRu: 'Богота', nameEn: 'Bogota', nameUk: 'Богота', countryRu: 'Колумбия', iata: 'BOG', lat: 4.711, lon: -74.0721, utcOffset: -5 },
  { id: 'lim', nameRu: 'Лима', nameEn: 'Lima', nameUk: 'Ліма', countryRu: 'Перу', iata: 'LIM', lat: -12.0464, lon: -77.0428, utcOffset: -5 },
  { id: 'scl', nameRu: 'Сантьяго', nameEn: 'Santiago', nameUk: 'Сантьяго', countryRu: 'Чили', iata: 'SCL', lat: -33.4489, lon: -70.6693, utcOffset: -4 },
  { id: 'bue', nameRu: 'Буэнос-Айрес', nameEn: 'Buenos Aires', nameUk: 'Буенос-Айрес', countryRu: 'Аргентина', iata: 'EZE', lat: -34.6037, lon: -58.3816, utcOffset: -3 },
  { id: 'rio', nameRu: 'Рио-де-Жанейро', nameEn: 'Rio de Janeiro', nameUk: 'Ріо-де-Жанейро', countryRu: 'Бразилия', iata: 'GIG', lat: -22.9068, lon: -43.1729, utcOffset: -3 },
  { id: 'cpt', nameRu: 'Кейптаун', nameEn: 'Cape Town', nameUk: 'Кейптаун', countryRu: 'ЮАР', iata: 'CPT', lat: -33.9249, lon: 18.4241, utcOffset: 2 },
  { id: 'nbo', nameRu: 'Найроби', nameEn: 'Nairobi', nameUk: 'Найробі', countryRu: 'Кения', iata: 'NBO', lat: -1.2921, lon: 36.8219, utcOffset: 3 },
  { id: 'cas', nameRu: 'Касабланка', nameEn: 'Casablanca', nameUk: 'Касабланка', countryRu: 'Марокко', iata: 'CMN', lat: 33.5731, lon: -7.5898, utcOffset: 1 },
  { id: 'syd', nameRu: 'Сидней', nameEn: 'Sydney', nameUk: 'Сідней', countryRu: 'Австралия', iata: 'SYD', lat: -33.8688, lon: 151.2093, utcOffset: 10 },
  { id: 'mel', nameRu: 'Мельбурн', nameEn: 'Melbourne', nameUk: 'Мельбурн', countryRu: 'Австралия', iata: 'MEL', lat: -37.8136, lon: 144.9631, utcOffset: 10 },
  { id: 'akl', nameRu: 'Окленд', nameEn: 'Auckland', nameUk: 'Окленд', countryRu: 'Новая Зеландия', iata: 'AKL', lat: -36.8485, lon: 174.7633, utcOffset: 12 },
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
