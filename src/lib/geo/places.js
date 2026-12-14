// Cartographic labels on the home map. tier 1 = cities, 2 = towns/resorts, 3 = capes.
// name stays Russian (it is the key for src/lib/i18n/places.js); kind/about have en/bg variants in i18n.
export const PLACES = [
	{
		name: 'Чёрное море', lat: 42.95, lon: 28.55, tier: 0, kind: 'Море', about: 'Почти без приливов, солёность вдвое ниже океанской. Купальный сезон с июня по сентябрь, в августе вода до 26 °C.',
		i18n: {
			en: { kind: 'Sea', about: 'Almost no tides, and about half as salty as the ocean. The swimming season runs from June to September; in August the water reaches 26 °C.' },
			bg: { kind: 'Море', about: 'Почти без приливи, солеността е наполовина по-ниска от океанската. Плажният сезон е от юни до септември, през август водата стига до 26 °C.' }
		}
	},
	{
		name: 'Варна', lat: 43.214, lon: 27.914, tier: 1, kind: 'Город · север', about: 'Третий по величине город Болгарии, «морская столица». Морской сад вдоль набережной, свой аэропорт, жизнь круглый год.',
		i18n: {
			en: { kind: 'City · north', about: 'Bulgaria’s third-largest city, known as the "sea capital". The Sea Garden runs along the seafront; the city has its own airport and stays busy all year.' },
			bg: { kind: 'Град · север', about: 'Третият по големина град в България, „морската столица“. Морска градина покрай крайбрежната алея, собствено летище, живот през цялата година.' }
		}
	},
	{
		name: 'Бургас', lat: 42.505, lon: 27.468, tier: 1, kind: 'Город · юг', about: 'Портовый город с аэропортом, Морским садом и озёрами вокруг. Центр южного побережья.',
		i18n: {
			en: { kind: 'City · south', about: 'A port city with an airport, the Sea Garden and lakes all around. The centre of the southern coast.' },
			bg: { kind: 'Град · юг', about: 'Пристанищен град с летище, Морска градина и езера наоколо. Център на южното крайбрежие.' }
		}
	},
	{
		name: 'Шабла', lat: 43.539, lon: 28.535, tier: 2, kind: 'Посёлок · крайний север', about: 'Тихий север: лагуны, широкие пустые пляжи и самый восточный маяк Болгарии.',
		i18n: {
			en: { kind: 'Small town · far north', about: 'The quiet north: lagoons, wide empty beaches and Bulgaria’s easternmost lighthouse.' },
			bg: { kind: 'Градче · краен север', about: 'Тихият север: лагуни, широки пусти плажове и най-източният фар на България.' }
		}
	},
	{
		name: 'Каварна', lat: 43.433, lon: 28.339, tier: 2, kind: 'Город · север', about: 'Степь, скалистый берег и гольф-поля над морем. Спокойный ритм, мало туристов.',
		i18n: {
			en: { kind: 'Town · north', about: 'Steppe, a rocky shore and golf courses above the sea. A calm pace and few tourists.' },
			bg: { kind: 'Град · север', about: 'Степ, скалист бряг и голф игрища над морето. Спокоен ритъм, малко туристи.' }
		}
	},
	{
		name: 'Балчик', lat: 43.407, lon: 28.163, tier: 2, kind: 'Город · север', about: 'Белые террасы над морем, дворец королевы Марии и ботанический сад.',
		i18n: {
			en: { kind: 'Town · north', about: 'White terraces above the sea, Queen Marie’s palace and a botanical garden.' },
			bg: { kind: 'Град · север', about: 'Бели тераси над морето, дворецът на кралица Мария и ботаническа градина.' }
		}
	},
	{
		name: 'Золотые Пески', lat: 43.285, lon: 28.043, tier: 2, kind: 'Курорт · север', about: 'Крупный курорт в 17 км от Варны, у природного парка с лесом до самого пляжа.',
		i18n: {
			en: { kind: 'Resort · north', about: 'A large resort 17 km from Varna, next to a nature park whose forest reaches the beach.' },
			bg: { kind: 'Курорт · север', about: 'Голям курорт на 17 км от Варна, до природен парк с гора чак до плажа.' }
		}
	},
	{
		name: 'Бяла', lat: 42.875, lon: 27.889, tier: 2, kind: 'Город · центр', about: 'Небольшой город над длинными пляжами, вокруг виноградники.',
		i18n: {
			en: { kind: 'Town · centre', about: 'A small town above long beaches, with vineyards all around.' },
			bg: { kind: 'Град · център', about: 'Малък град над дълги плажове, наоколо има лозя.' }
		}
	},
	{
		name: 'Обзор', lat: 42.82, lon: 27.88, tier: 2, kind: 'Посёлок · центр', about: 'Курортный посёлок с одним из самых длинных песчаных пляжей побережья.',
		i18n: {
			en: { kind: 'Small town · centre', about: 'A resort town with one of the longest sandy beaches on the coast.' },
			bg: { kind: 'Градче · център', about: 'Курортно градче с един от най-дългите пясъчни плажове по крайбрежието.' }
		}
	},
	{
		name: 'Солнечный Берег', lat: 42.695, lon: 27.71, tier: 2, kind: 'Курорт · юг', about: 'Крупнейший курорт страны: длинный пологий пляж, рядом старый Несебр.',
		i18n: {
			en: { kind: 'Resort · south', about: 'The country’s largest resort: a long, gently sloping beach, with old Nesebar next door.' },
			bg: { kind: 'Курорт · юг', about: 'Най-големият курорт в страната: дълъг полегат плаж, а до него е старият Несебър.' }
		}
	},
	{
		name: 'Несебр', lat: 42.659, lon: 27.735, tier: 2, kind: 'Город · юг', about: 'Старый город на полуострове входит в список ЮНЕСКО. Новый город стоит на материке.',
		i18n: {
			en: { kind: 'Town · south', about: 'The old town on the peninsula is a UNESCO World Heritage site. The new town is on the mainland.' },
			bg: { kind: 'Град · юг', about: 'Старият град на полуострова е в списъка на ЮНЕСКО. Новият град е на сушата.' }
		}
	},
	{
		name: 'Поморие', lat: 42.556, lon: 27.64, tier: 2, kind: 'Город · юг', about: 'Город на полуострове: соляные озёра, лечебные грязи, винодельни.',
		i18n: {
			en: { kind: 'Town · south', about: 'A town on a peninsula: salt lakes, healing mud, wineries.' },
			bg: { kind: 'Град · юг', about: 'Град на полуостров: солени езера, лечебна кал, винарни.' }
		}
	},
	{
		name: 'Созополь', lat: 42.418, lon: 27.696, tier: 2, kind: 'Город · юг', about: 'Один из древнейших городов на побережье. Старый город с деревянными домами стоит на мысе.',
		i18n: {
			en: { kind: 'Town · south', about: 'One of the oldest towns on the coast. Its old town of wooden houses sits on a cape.' },
			bg: { kind: 'Град · юг', about: 'Един от най-древните градове по крайбрежието. Старият град с дървени къщи е разположен на нос.' }
		}
	},
	{
		name: 'Приморско', lat: 42.268, lon: 27.758, tier: 2, kind: 'Курорт · юг', about: 'Пляжи между двумя бухтами, рядом заповедник Ропотамо.',
		i18n: {
			en: { kind: 'Resort · south', about: 'Beaches between two bays, with the Ropotamo reserve nearby.' },
			bg: { kind: 'Курорт · юг', about: 'Плажове между два залива, наблизо е резерватът Ропотамо.' }
		}
	},
	{
		name: 'Царево', lat: 42.17, lon: 27.85, tier: 2, kind: 'Город · крайний юг', about: 'Тихие бухты у подножия Странджи, ближе к турецкой границе.',
		i18n: {
			en: { kind: 'Town · far south', about: 'Quiet bays at the foot of the Strandzha mountains, closer to the Turkish border.' },
			bg: { kind: 'Град · краен юг', about: 'Тихи заливи в подножието на Странджа, по-близо до турската граница.' }
		}
	},
	{
		name: 'мыс Калиакра', lat: 43.361, lon: 28.466, tier: 3, kind: 'Мыс · север', about: 'Скалы высотой около 70 метров над морем, руины крепости, заповедник.',
		i18n: {
			en: { kind: 'Cape · north', about: 'Cliffs about 70 metres high above the sea, the ruins of a fortress and a nature reserve.' },
			bg: { kind: 'Нос · север', about: 'Скали с височина около 70 метра над морето, руини на крепост, резерват.' }
		}
	},
	{
		name: 'мыс Эмине', lat: 42.703, lon: 27.9, tier: 3, kind: 'Мыс · центр', about: 'Место, где Балканы уходят в море. Делит побережье на север и юг.',
		i18n: {
			en: { kind: 'Cape · centre', about: 'Where the Balkan Mountains run down into the sea. It divides the coast into north and south.' },
			bg: { kind: 'Нос · център', about: 'Мястото, където Балканът се спуска в морето. Дели крайбрежието на север и юг.' }
		}
	}
];

/** kind/about of a place in a language (Russian fields are the default) */
export const placeText = (pl, lang) => ({ kind: pl.i18n?.[lang]?.kind ?? pl.kind, about: pl.i18n?.[lang]?.about ?? pl.about });

export const LIGHTHOUSES = [
	{ name: 'Шабла', lat: 43.5394, lon: 28.6047 },
	{ name: 'Калиакра', lat: 43.3613, lon: 28.4654 },
	{ name: 'Галата', lat: 43.1747, lon: 27.9369 },
	{ name: 'Эмине', lat: 42.7033, lon: 27.9011 }
];

export const AIRPORTS = [
	{ name: 'Варна', lat: 43.2321, lon: 27.8251 },
	{ name: 'Бургас', lat: 42.5696, lon: 27.5152 }
];
