// DEMO DATA for the trail page, like trails.mjs: made up, not verified trail information.
// Keyed by trail name. Trails that are not here keep their short steps and have no comments, so the
// empty states stay visible too. `hiker` is the index of an account in DEMO_HIKERS, `photo` a key
// of src/content/demoTrailPhotos.json taken at the same place.

/** Longer route descriptions than in trails.mjs. */
export const demoSteps = {
  'Stara planina – uspon na Midžor sa Babinog zuba': [
    'Od planinarskog doma Babin zub širokim putem preko pašnjaka do prvog sedla. Uspon je blag, dobar za zagrevanje.',
    'Travnatim grebenom ka jugoistoku. Staza je utabana, ali je greben otvoren, pa vetar ume da bude jak i leti.',
    'Kratak spust do sedla ispod vrha. Ovo je poslednje mesto zaklonjeno od vetra i dobro mesto za odmor.',
    'Završni strmi uspon po travi i sitnom kamenu do Midžora, najvišeg vrha Stare planine.',
    'Povratak istim putem. U magli se držite markacije, jer se na pašnjacima staza lako izgubi.',
  ],
  'Rtanj – uspon na Šiljak': [
    'Polazak iz sela Rtanj, kroz borovu šumu do početka serpentina.',
    'Serpentinama uz istočnu padinu. Hlada ima samo na početku, pa krenite rano.',
    'Kameniti završni uspon otvorenom padinom, uz stalan pogled na okolna sela.',
    'Šiljak i ostaci kapele na vrhu. Silazak istim putem, oprezno po sitnom kamenju.',
  ],
  'Suva planina – uspon na Trem': [
    'Bojanine vode, izletište i početak markirane staze.',
    'Strma šumska staza kroz bukvu do ivice grebena. Najteži deo uspona je odmah na početku.',
    'Grebenom preko trave i kamena, sa pogledom na Niš. Ivica je mestimično strma.',
    'Trem, najviši vrh Suve planine. Za povratak ostavite bar dva sata dnevnog svetla.',
  ],
  'Tara – vidikovac Banjska stena': [
    'Mitrovac, parking kod dečjeg odmarališta.',
    'Širokim šumskim putem kroz smrču i jelu, gotovo bez uspona.',
    'Vidikovac iznad jezera Perućac i kanjona Drine. Držite decu za ruku uz ivicu.',
  ],
  'Prokletije – Volušnica iz doline Grebaje': [
    'Dolina Grebaje, kod katuna i poslednjeg parkinga.',
    'Strm uspon kroz bukovu šumu. Dobitak visine je brz, pa držite ravnomeran tempo.',
    'Katun i izvor na ivici šume. Ovde dopunite vodu, dalje je nema.',
    'Grebenom Volušnice naspram stena Karanfila, najlepši deo ture.',
  ],
  'Zlatibor – uz potok do vodopada Gostilje': [
    'Ulaz u park i silazak drvenim stepenicama do potoka.',
    'Staza uz potok preko drvenih mostića. Posle kiše daske su klizave.',
    'Vodopad Gostilje i povratak istim putem.',
  ],
}

export const demoComments = {
  'Stara planina – uspon na Midžor sa Babinog zuba': [
    { hiker: 0, title: 'Vetar na grebenu je ozbiljan', text: 'Krenuli smo u šest i na sedlu bili pre devet. Dole nije bilo ni daška, a na grebenu smo odmah obukli jakne. Ponesite i kapu, čak i u julu.' },
    { hiker: 1, title: 'Odlično za prvi vrh preko dve hiljade', text: 'Uspon je dug, ali nigde nije tehnički težak.\n\nMarkacija je dobra do poslednjeg sedla, a odatle se vrh vidi sve vreme. Vode na grebenu nema, mi smo poneli po dva litra i popili sve.', photo: 'babin-zub' },
    { hiker: 2, title: 'Magla na povratku', text: 'Na silasku nas je uhvatila magla i na pašnjacima smo dva puta izgubili stazu. Snimljen trag na telefonu nam je mnogo pomogao.' },
    { hiker: 3, title: 'Lepo, ali gužva vikendom', text: 'Subotom je na vrhu bilo pedesetak ljudi. Radnim danom je sigurno mirnije.' },
    { hiker: 0, title: 'Drugi put, u septembru', text: 'Boje su lepše nego leti, a temperatura idealna za hodanje. Dan je kraći, pa krenite ranije.' },
    { hiker: 2, title: 'Borovnice uz stazu', text: 'U avgustu ih ima svuda oko prvog sedla. Računajte pola sata više nego što piše.' },
  ],
  'Rtanj – uspon na Šiljak': [
    { hiker: 1, title: 'Bez hlada do vrha', text: 'Posle šume nema nijednog drveta. U junu smo krenuli u pet ujutru i to je bila dobra odluka.' },
    { hiker: 3, title: 'Svitanje sa istočne padine', text: 'Vredi ustati u tri. Senka planine koja se pruža preko ravnice je nešto što se pamti.', photo: 'rtanj-pogled' },
  ],
  'Suva planina – uspon na Trem': [
    { hiker: 0, title: 'Greben je nagrada', text: 'Prvi sat kroz šumu je naporan, a onda se otvori pogled koji traje do vrha.', photo: 'suva-planina' },
    { hiker: 2, title: 'Zimi samo sa derezama', text: 'Išli smo u februaru i gornji deo je bio zaleđen. Bez dereza i cepina se ne ide.', photo: 'trem-zima' },
  ],
  'Tara – vidikovac Banjska stena': [
    { hiker: 1, title: 'Savršeno sa decom', text: 'Deca od pet i osam godina prešla su sve bez nošenja. Na samom vidikovcu ih držite za ruku.' },
    { hiker: 0, title: 'Dođite pred zalazak', text: 'Svetlo nad Drinom je tada najlepše, a većina ljudi je već otišla.', photo: 'perucac' },
  ],
  'Prokletije – Volušnica iz doline Grebaje': [
    { hiker: 3, title: 'Najlepša staza na kojoj sam bila', text: 'Pogled na Karanfile sa grebena ne može da se opiše. Uspon kroz šumu je strm, ali kratak.', photo: 'grebaje' },
    { hiker: 2, title: 'Vodu uzmite na katunu', text: 'Izvor je radio i krajem avgusta. Posle njega vode nema do povratka u dolinu.' },
  ],
  'Zlatibor – uz potok do vodopada Gostilje': [
    { hiker: 2, title: 'Kratko i osvežavajuće', text: 'Idealno za vreo dan. Pored potoka je bar pet stepeni hladnije.', photo: 'gostilje-potok' },
  ],
}

/** One more crossing with a photograph each; hiker, date, minutes, km, weather, photo. */
export const demoPhotoTransits = {
  'Stara planina – uspon na Midžor sa Babinog zuba': [
    [0, '2026-09-19', 372, 14.9, 'sunny', 'babin-zub'],
    [1, '2026-07-04', 415, 14.5, 'cloudy', null],
    [2, '2026-08-22', 398, 15.1, 'fog', null],
    [3, '2026-10-10', 441, 14.5, 'rain', null],
  ],
  'Suva planina – uspon na Trem': [[2, '2026-02-14', 455, 13.9, 'snow', null]],
  'Rtanj – uspon na Šiljak': [[3, '2026-06-20', 318, 11.2, 'sunny', 'rtanj-vidik']],
}
