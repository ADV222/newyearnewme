/* ---- popisi: vježbe, hrana, suplementi (okvirne vrijednosti) ---- */
const MUS = {pr:['Prsa','g'],le:['Leđa','g'],ra:['Ramena','g'],bi:['Biceps','g'],tc:['Triceps','g'],po:['Podlaktice','g'],tb:['Trbuh','g'],kv:['Kvadriceps','d'],lo:['Stražnja loža','d'],gl:['Stražnjica','d'],li:['Listovi','d']};
/* kategorije u izborniku vježbi */
const GRP = {pr:['Prsa',['pr']],le:['Leđa',['le']],ra:['Ramena',['ra']],bi:['Biceps',['bi']],tc:['Triceps',['tc']],po:['Podlaktice',['po']],tb:['Trbušni',['tb']],no:['Noge',['kv','lo','li']],gl:['Stražnjica',['gl']]};
const musName = m => m==='tb' ? 'Trbušni' : ['kv','lo','li'].includes(m) ? 'Noge: '+MUS[m][0].toLowerCase() : MUS[m]?.[0];
/* aktivnosti: vrsta, naziv, MET (kcal na sat = MET x kg), dio tijela koji najviše opterećuju. Izvor: 2024 Adult Compendium of Physical Activities; padel i ostalo su procjena */
const TYPES = {gym:'Teretana',kar:'Kardio',spo:'Sport'};
const ACT_ = {gym:['gym','Teretana',5,'b'],
trcanje:['kar','Trčanje, oko 10 km/h',9.3,'l'],jogging:['kar','Lagano trčanje',7.5,'l'],trcanje12:['kar','Brzo trčanje, oko 12 km/h',11.8,'l'],hodanje:['kar','Hodanje, umjereno',3.8,'l'],brzo:['kar','Brzo hodanje',4.8,'l'],planinarenje:['kar','Planinarenje',6,'l'],bicikl:['kar','Bicikl',7,'l'],sobni:['kar','Sobni bicikl',6.8,'l'],spinning:['kar','Spinning',9,'l'],elipticni:['kar','Eliptični trenažer',5,'b'],veslanje:['kar','Veslački trenažer',7.3,'b'],stepenice:['kar','Stepenice (stepper)',9.3,'l'],uze:['kar','Preskakanje užeta',11,'b'],hiit:['kar','HIIT',7,'b'],kruzni:['kar','Kružni trening',5,'b'],aerobik:['kar','Aerobik',7.3,'b'],plivanje:['kar','Plivanje, umjereno',5.8,'u'],plivanjeb:['kar','Plivanje, brzo',9.8,'u'],
nogomet:['spo','Nogomet, rekreativno',7,'l'],nogometn:['spo','Nogomet, utakmica',9.5,'l'],futsal:['spo','Futsal (mali nogomet)',7.8,'l'],kosarka:['spo','Košarka, rekreativno',7.5,'b'],kosarkau:['spo','Košarka, utakmica',8,'b'],rukomet:['spo','Rukomet',12,'b'],odbojka:['spo','Odbojka, rekreativno',4,'b'],odbojkan:['spo','Odbojka, natjecateljski',6,'b'],odbojkap:['spo','Odbojka na pijesku',8,'b'],tenis:['spo','Tenis, rekreativno',6.8,'b'],tenisp:['spo','Tenis, pojedinačno',8,'b'],padel:['spo','Padel (procjena)',6.5,'b'],badminton:['spo','Badminton',5.5,'b'],squash:['spo','Squash',7.3,'b'],stolni:['spo','Stolni tenis',4,'u'],vaterpolo:['spo','Vaterpolo',10,'b'],boks:['spo','Boks, sparing',7.8,'b'],vreca:['spo','Boks, vreća',5.8,'u'],borilacki:['spo','Borilački sportovi, karate',10.3,'b'],judo:['spo','Judo',11.3,'b'],hrvanje:['spo','Hrvanje',6,'b'],ragbi:['spo','Ragbi',8.3,'b'],hokej:['spo','Hokej na ledu',8,'b'],penjanje:['spo','Penjanje',8,'b'],gimnastika:['spo','Gimnastika',3.8,'b'],golf:['spo','Golf',4.5,'b'],skate:['spo','Skateboard',5,'l'],jahanje:['spo','Jahanje',5.5,'l'],kajak:['spo','Kajak',5,'u'],sup:['spo','SUP',6.5,'b'],bocanje:['spo','Boćanje',3.3,'u'],kuglanje:['spo','Kuglanje',3.8,'u'],ostalo:['spo','Drugi sport (procjena)',6,'b']};
const OLDACT = ['gym','gym','trcanje','hodanje','bicikl','nogomet','plivanje','ostalo'];
const actOf = p => ACT_[p?.act] ? p.act : OLDACT[p?.sport] || 'gym';
const kgNow = () => settings.profile?.kg || 75;
const perH = (act,own,rpe,tez) => num(own)>0 ? num(own) : (act==='gym' && tez ? 3.5+Math.max(0,tez-2)/8*2.5 : act==='gym' && rpe ? {1:3.5,2:5,3:6,4:6}[rpe] : ACT_[act][2])*kgNow();
const REGION = {koljeno:'l',kuk:'l',glezanj:'l',loza:'l',kvad:'l',list:'l',rame:'u',lakat:'u',zapesce:'u',gornja:'u',prsa:'u',ruka:'u'};
const EXSRC = {
pr:'Potisak s ravne klupe (šipka);Kosi potisak s bučicama;Potisak s bučicama na ravnoj klupi;Kosi potisak sa šipkom;Sklekovi;Razvlačenje bučicama;Križanje sajli;Propadanja za prsa;Potisak na spravi;Peck deck;Potisak s negativne klupe;Križanje sajli odozdo;Pullover s bučicom;Sklekovi s nogama na povišenju;Potisak na Smith spravi',
le:'Mrtvo dizanje;Zgibovi;Povlačenje na lat spravi;Veslanje u pretklonu (šipka);Veslanje jednom rukom (bučica);Veslanje na sajli sjedeći;T-bar veslanje;Zgibovi podhvatom;Povlačenje ravnim rukama;Veslanje na spravi;Povlačenje uskim hvatom;Obrnuto veslanje (vlastita težina);Slijeganje ramenima;Hiperekstenzije;Veslanje s osloncem na prsa',
ra:'Potisak iznad glave (šipka);Potisak iznad glave s bučicama;Odručenje bučicama;Odručenje na sajli;Predručenje bučicama;Stražnje rame s bučicama u pretklonu;Povlačenje užeta prema licu;Arnold potisak;Potisak na spravi za ramena;Obrnuti peck deck;Uspravno veslanje;Odručenje na spravi;Predručenje s utegom;Landmine potisak;Pike sklekovi',
bi:'Pregib sa šipkom;Pregib s bučicama;Čekić pregib;Pregib s EZ šipkom;Scott pregib;Pregib na sajli;Pregib na kosoj klupi;Koncentracijski pregib;Pregib na spravi;Čekić pregib s užetom;Zottman pregib;Spider pregib;Bayesian pregib na sajli;Pregib obrnutim hvatom;Naizmjenični pregib s rotacijom',
tc:'Potisak na sajli s užetom;Potisak na sajli sa šipkom;Francuski potisak;Uski potisak s klupe;Propadanja na razboju;Ekstenzija iznad glave s bučicom;Ekstenzija iznad glave na sajli;Propadanja na klupi;Dijamantni sklekovi;Kickback s bučicom;Kickback na sajli;Potisak na sajli jednom rukom;JM potisak;Potisak na spravi za triceps;Ekstenzija bučicama ležeći',
po:'Pregib zapešća sa šipkom;Obrnuti pregib zapešća;Farmerova šetnja;Vis na šipki;Pregib zapešća s bučicom;Obrnuti pregib s EZ šipkom;Pregib zapešća iza leđa;Namatanje utega;Stisak pločastih utega;Stiskanje opruge;Vis na ručniku;Pronacija i supinacija s bučicom;Pregib zapešća na sajli;Nošenje bučica;Držanje šipke na vrijeme',
tb:'Plank;Trbušnjaci;Podizanje nogu u visu;Trbušnjaci na sajli;Ruski twist;Bočni plank;Ab wheel;Bicikl trbušnjaci;Podizanje nogu ležeći;Podizanje koljena u visu;Mrtva buba;Hollow hold;Pallof potisak;Obrnuti trbušnjaci;Planinar',
kv:'Čučanj sa šipkom;Prednji čučanj;Potisak nogama;Nožna ekstenzija;Bugarski čučanj;Iskorak u hodu;Hack čučanj;Goblet čučanj;Iskorak unatrag;Iskorak na povišenje;Čučanj na Smith spravi;Čučanj s vlastitom težinom;Sissy čučanj;Čučanj uza zid;Pendulum čučanj',
lo:'Rumunjsko mrtvo dizanje;Ležeći nožni pregib;Sjedeći nožni pregib;Mrtvo dizanje ispruženih nogu;Good morning;Nordijski pregib;Rumunjsko mrtvo dizanje s bučicama;Mrtvo dizanje na jednoj nozi;Stojeći nožni pregib;Nožni pregib na lopti;Glute-ham raise;Kettlebell zamah;Klizni nožni pregib;Provlačenje sajle kroz noge;Mrtvo dizanje na trap šipki',
gl:'Hip thrust;Glute bridge;Sumo mrtvo dizanje;Kickback na sajli za stražnjicu;Abdukcija na spravi;Glute bridge na jednoj nozi;Hip thrust na spravi;Kosi iskorak unatrag;Hodanje s gumom u stranu;Abdukcija na sajli;Frog pumps;Podizanje noge u uporu;Sumo čučanj;Školjka s gumom;Hiperekstenzija za stražnjicu',
li:'Podizanje na prste stojeći;Podizanje na prste sjedeći;Podizanje na prste na nožnoj preši;Podizanje na prste na jednoj nozi;Donkey podizanje na prste;Podizanje na prste na Smith spravi;Podizanje na prste s bučicama;Podizanje na prste na stepenici;Podizanje na prste na hack spravi;Preskakanje užeta;Podizanje prednjeg dijela stopala;Hodanje na prstima;Podizanje na prste sa šipkom;Poskoci na prstima;Podizanje na prste s izdržajem'};
/* koji mišići još rade u svakoj vježbi, istim redom kao gore: još glavni|pomažu|blago. Crveno boje samo glavni. Uspoređeno s otvorenom bazom free-exercise-db */
const EXPSRC = {
pr:'|tc raf;|raf tc;|tc raf;|raf tc;|tc raf|tb;||raf;||raf;|tc raf;|tc raf;||raf;|tc|raf;|raf;|lel|tc;|raf tc|tb;|tc raf',
le:'gl lo|kv po let|tb;|bi|po rab;|bi|po rab;|bi rab|po lo;|bi rab|po;|bi rab|po;|bi rab|po lo;|bi|po;||tc rab;|bi rab|po;|bi|po rab;|bi rab|po;|po;|gl lo;|bi rab|po',
ra:'|tc|let pr;|tc|let pr;||let;||let;||pr;||let;|let|bi;|tc|let pr;|tc|let pr;||let;|let|bi po;||let;||pr;|tc pr|tb;|tc|pr',
bi:'||po;||po;|po;||po;||po;||po;||po;||po;||po;|po;|po;||po;||po;|po;||po',
tc:';;;|pr raf;|pr raf;;;|raf|pr;|pr raf|tb;;;;|pr|raf;;',
po:';;|let|tb;||lel;;|bi;;;;;||lel;;;|let|tb;||let',
tb:';;||kv;;;;||lel;||kv;||kv;||kv;;||kv;;;||kv raf',
kv:'|gl|lo led;|gl|lo led;|gl|lo;;gl||lo;|gl|lo;|gl|lo;|gl|lo;|gl|lo;|gl|lo;|gl|lo;|gl|lo;;||gl;|gl|lo',
lo:'|gl|led po;||li;||li;|gl led|po;|gl led;||gl li;|gl|led po;|gl|led;||li;|gl|li;|gl|li led;|gl|led raf;|gl|li;gl||led;gl kv|let|po led',
gl:'|lo|kv;|lo;lo|kv|led po;||lo;;|lo;|lo;|kv|lo;;;;||lo;kv||lo;;|lo|led',
li:';;;;;;;;;||kv;;;;||kv;'};
const EXS = Object.entries(EXSRC).flatMap(([m,s])=>{ const u = EXPSRC[m].split(';'); return s.split(';').map((n,i)=>{ const [g,p,b] = (u[i]||'').split('|').map(x=>x?x.split(' '):[]); return {n,m,gl:[m,...g],po:p||[],bl:b||[]} }) });
/* dio mišića: skupina, naziv, oblik glagola */
const DIO = {pr:['pr','prsa','su','radila'],le:['le','leđa','su','radila'],ra:['ra','ramena','su','radila'],bi:['bi','biceps','je','radio'],tc:['tc','triceps','je','radio'],po:['po','podlaktice','su','radile'],tb:['tb','trbuh','je','radio'],kv:['kv','kvadriceps','je','radio'],lo:['lo','stražnja loža','je','radila'],gl:['gl','stražnjica','je','radila'],li:['li','listovi','su','radili'],
raf:['ra','prednji dio ramena','je','radio'],rab:['ra','stražnji dio ramena','je','radio'],let:['le','trapez','je','radio'],led:['le','donji dio leđa','je','radio'],lel:['le','široki leđni mišić','je','radio']};
const exInfo = e => EXS.find(x=>x.n===e.n) || {gl:e.m?[e.m]:[],po:[],bl:[]};
const FOODSRC = {
'Meso':`Piletina, prsa: sirova=120/kuhana=150/na žaru=165/pečena s uljem=190/pohana=260
Piletina, batak i zabatak: kuhana=185/pečena bez kože=180/pečena s kožom=230/pohana=290
Piletina, krilca: pečena=265/pržena=320
Puretina, prsa: kuhana=135/na žaru=145/pečena s uljem=175/pohana=250
Junetina, nemasna: kuhana=200/na žaru=190/pirjana=215
Biftek: na žaru=200/na maslacu=240
Ramstek: na žaru=230/pržen=265
Teletina: pečena=175/pohana (bečki)=270
Svinjski kotlet: na žaru=230/pečen=240/pohan=320
Svinjski lungić: na žaru=150/pečen=165/pohan=260
Svinjski vrat: na žaru=300/pečen=310
Pečena svinjetina s kožom: pečena=350
Janjetina: pečena=270/s ražnja=290
Mljeveno meso, miješano: sirovo=260/prženo=270
Mljevena junetina: sirova=220/pržena=245
Ćevapi: na žaru=270
Pljeskavica: na žaru=265
Hrenovke: kuhane=280/pečene=300
Kobasica: kuhana=290/pečena=325
Slanina: sirova=460/pržena=540
Pršut: sušen=260
Šunka: kuhana=115/dimljena=145
Salama: zimska=430/pileća=160/parizer=270
Jetrica, pileća: pirjana=165/pržena=190
Patka: pečena s kožom=335`,
'Riba':`Losos: sirov=205/na žaru=215/pečen=210/dimljeni=170
Tuna: u vlastitom soku=110/u ulju, ocijeđena=195/svježa na žaru=145
Orada: na žaru=135/pečena s uljem=165
Brancin: na žaru=125/pečen s uljem=160
Oslić: kuhan=90/na žaru=100/pohan=215
Bakalar: kuhan=105/na bijelo=160/pohan=220
Srdele: na žaru=185/pržene=260/u ulju=210
Skuša: na žaru=235/dimljena=300/u ulju=290
Pastrva: na žaru=165/pržena=215
Lignje: na žaru=115/pržene=200/pohane=240
Hobotnica: kuhana=150/salata=170
Škampi: kuhani=100/na buzaru=140/pohani=240
Dagnje: na buzaru=135
Riblji štapići: pečeni=210/prženi=260`,
'Jaja i mliječno':`Jaja: kuhana=145/pržena na ulju=195/kajgana=165/omlet=160/omlet sa sirom=215/poširana=143
Bjelanjak: kuhan=52
Mlijeko: 0,9%=43/2,8%=59/3,5%=65
Jogurt: obični 2,8%=60/voćni=90/grčki 10%=125/grčki 0%=57
Skyr: prirodni=63/voćni=80
Kefir: obični=55
Svježi sir: posni=75/polumasni=110/s vrhnjem=150
Zrnati sir: obični=98/light=75
Gauda: obična=356/light=260
Edamer: obični=325
Mozzarella: obična=250/light=165
Parmezan: ribani=400
Feta: obična=265
Paški sir: obični=400
Topljeni sir: namaz=250
Sir: pohani=330/na žaru=320
Proteinski puding: gotov=80`,
'Prilozi i žitarice':`Riža: suha=355/kuhana=130/pržena=180/rižoto=160
Riža, integralna: kuhana=120
Tjestenina: suha=355/kuhana=155/integralna kuhana=145
Njoki: kuhani=150
Krumpir: kuhan=85/pire=105/pečen s uljem=150/pomfrit=310/restani=145/iz air fryera=140
Batat: kuhan=76/pečen=90/pržen=250
Palenta: kuhana=75/pržena=140
Kuskus: kuhan=112
Kvinoja: kuhana=120
Bulgur: kuhan=83
Heljda: kuhana=92
Zobene pahuljice: suhe=375/kuhane na vodi=70/kuhane na mlijeku=105
Granola: suha=460
Kukuruzne pahuljice: suhe=378
Mlinci: s masnoćom=230
Grah: kuhan=125/iz limenke=95
Leća: kuhana=116
Slanutak: kuhan=164/pečen=210
Humus: obični=230`,
'Povrće':`Brokula: kuhana=35/pečena s uljem=80
Cvjetača: kuhana=25/pohana=190
Mrkva: sirova=41/kuhana=35
Rajčica: sirova=18
Krastavac: sirov=15/kiseli=12
Paprika: sirova=28/pečena=45
Zelena salata: bez uvoza=15/s uljem=70
Kupus: sirov=25/kuhan=23/salata s uljem=70
Špinat: kuhan=23/na mlijeku=75
Blitva: kuhana=20/s krumpirom i uljem=85
Tikvice: na žaru=30/pohane=200
Patlidžan: na žaru=35/pohani=220
Gljive: sirove=22/pirjane=55
Grašak: kuhan=80
Kukuruz: kuhan=96/iz limenke=80
Mahune: kuhane=35
Luk: sirov=40/pržen=130
Šparoge: kuhane=22
Đuveč: kuhan=70
Avokado: sirov=160`,
'Voće i orašasto':`Jabuka: svježa=52
Banana: svježa=89
Naranča: svježa=47
Mandarina: svježa=53
Kruška: svježa=57
Grožđe: svježe=69
Jagode: svježe=32
Borovnice: svježe=57
Maline: svježe=52
Lubenica: svježa=30
Dinja: svježa=34
Breskva: svježa=39
Šljive: svježe=46/suhe=240
Kivi: svjež=61
Ananas: svjež=50
Smokve: svježe=74/suhe=250
Datulje: suhe=280
Orasi: sirovi=654
Bademi: sirovi=580/prženi=600
Lješnjaci: sirovi=628
Indijski oraščić: pržen=575
Kikiriki: prženi=590
Maslac od kikirikija: obični=590`,
'Jela':`Pizza: margherita=250/šunka i sir=265/salama=285
Hamburger: s pecivom=250/sa sirom=270
Ćevapi u lepinji: gotovi=260
Kebab: u tortilji=215/u lepinji=225
Burek: s mesom=300/sa sirom=290
Sendvič: šunka i sir=250/tuna=230/piletina=215
Lazanje: s mesom=150
Špageti: bolonjez=140/carbonara=200/s rajčicom=125
Sarma: kuhana=120
Punjena paprika: kuhana=105
Gulaš: juneći=115
Čobanac: kuhan=95
Grah varivo: s kobasicom=125/bez mesa=85
Musaka: pečena=145
Pašticada: s umakom=150
Juha: pileća s rezancima=35/goveđa=30/krem od povrća=55
Štrukli: kuhani=210/zapečeni=260
Sushi: miješani=145
Tortilja: s piletinom=195
Salata: Cezar=170/francuska=200/s tunom=110
Palačinke: prazne=225/s Nutellom=320/s pekmezom=250/proteinske=180`,
'Slatko i grickalice':`Čokolada: mliječna=535/tamna=580/bijela=540
Nutella: namaz=540
Keksi: obični=460/s čokoladom=500
Kroasan: maslac=406/čokolada=430
Krafna: s pekmezom=340
Kolač: biskvitni=350/čokoladna torta=390/cheesecake=320
Sladoled: vanilija=205/čokolada=215/sorbet=130
Proteinska pločica: obična=370
Čips: krumpirov=536
Kokice: bez ulja=387/s uljem=500
Štapići: slani=390
Med: obični=304
Džem: obični=250
Šećer: bijeli=400`,
'Pića':`Coca-Cola: obična=42/zero=0
Sok od naranče: 100%=45
Sok od jabuke: 100%=46
Ledeni čaj: obični=30
Energetsko piće: obično=45/bez šećera=3
Kava: crna=2/s mlijekom=25/latte=50/cappuccino=40
Kakao: s mlijekom=80
Pivo: svijetlo=43/bezalkoholno=25/radler=40
Vino: bijelo=82/crno=85
Žestoko piće: 40%=230`};
const FOODS = Object.entries(FOODSRC).flatMap(([c,t])=>t.split('\n').flatMap(l=>{ const i = l.indexOf(': '), n = l.slice(0,i); return l.slice(i+2).split('/').map(x=>{ const j = x.lastIndexOf('='); return {c,n:n+' ('+x.slice(0,j)+')',k:+x.slice(j+1)} }) }));
/* kruh: kcal/100 g, grama po feti ili komadu */
const BREAD = [['Bijeli kruh',265,35],['Polubijeli kruh',255,35],['Integralni kruh',240,35],['Raženi kruh',235,40],['Kukuruzni kruh',250,45],['Kruh sa sjemenkama',285,40],['Tost',270,25],['Baguette (kriška)',270,20],['Kajzerica (komad)',280,60],['Lepinja (komad)',265,100],['Tortilja (komad)',305,45],['Proteinski kruh',260,40]];
/* prilozi: kcal/100 g, uobičajena porcija */
const SIDES = [['Riža, kuhana',130,150],['Krumpir, kuhan',85,200],['Pire krumpir',105,200],['Pečeni krumpir',150,200],['Pomfrit',310,150],['Batat, pečen',90,200],['Tjestenina, kuhana',155,180],['Njoki',150,200],['Palenta',75,200],['Mlinci',230,150],['Blitva s krumpirom',85,200],['Miješano povrće, pirjano',70,150],['Grah',125,150],['Zelena salata s uljem',70,100],['Kupus salata',70,100],['Francuska salata',200,100],['Majoneza',680,15],['Light majoneza',290,15],['Kečap',105,20],['Senf',70,10],['Ajvar',110,30],['Tartar umak',450,30],['BBQ umak',170,25],['Umak od jogurta i češnjaka',110,30],['Umak od gljiva',110,80],['Umak od rajčice',50,100],['Pesto',480,25],['Kajmak',480,30],['Kiselo vrhnje',190,30],['Maslinovo ulje',884,10],['Maslac',740,10],['Ribani sir',370,20],['Humus',230,40]];
const MILK = [['Mlijeko 0,9%',43],['Mlijeko 2,8%',59],['Mlijeko 3,5%',65],['Mlijeko bez laktoze',47],['Zobeno',45],['Bademovo, nezaslađeno',15],['Sojino',40],['Rižino',50],['Kokosovo piće',20]];
const SUPS = 'Whey protein;Whey izolat;Kazein protein;Veganski protein;Proteinski gainer;Kreatin monohidrat;Pre-workout;Kofein;BCAA;EAA;Beta-alanin;Citrulin malat;Arginin;Glutamin;Taurin;HMB;L-karnitin;Tirozin;Elektroliti;Izotonik;Ugljikohidrati u prahu;Omega-3;Multivitamin;Vitamin A;Vitamin B kompleks;Vitamin B12;Vitamin C;Vitamin D3;Vitamin D3 + K2;Vitamin E;Vitamin K2;Folna kiselina;Biotin;Magnezij;Cink;ZMA;Željezo;Kalcij;Kalij;Selen;Jod;Krom;Kolagen;Glukozamin;Kondroitin;MSM;Hijaluronska kiselina;Kurkumin;Koenzim Q10;Probiotik;Psyllium vlakna;Probavni enzimi;Ashwagandha;Rhodiola;Ginseng;Maca;Ginkgo biloba;L-teanin;Melatonin;GABA;5-HTP;Valerijana;Spirulina;Klorela;Ekstrakt zelenog čaja;Resveratrol;Lecitin;Alfa-lipoična kiselina;NAC;Tribulus;Propolis;Ehinacea;Matična mliječ'.split(';');
const norm = s => String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase();
/* dio tijela: riječi, pogođeni mišići, rizične vježbe, rizični sportovi */
const PARTS = {
koljeno:['Koljeno',/koljen|menisk|patel|ligament/,['kv','lo','gl','li'],/cucanj|iskorak|mrtvo|skok|planinar|preskak|hodanj|setnj|noge na povis/],
donja:['Donji dio leđa',/kriz|donj\w* (dio )?led|slabin|lumb|isijas|disk|hernij/,['le','lo','kv','gl'],/mrtvo|pretklon|good morning|cucanj|twist|setnj|iznad glave|trbusnjaci|podizanje nogu|ab wheel|hollow/],
rame:['Rame',/rame|rotator/,['pr','ra','tc','le'],/iznad glave|zgib|vis|propadanj|sklek|pull|setnj|plank|ab wheel/],
lakat:['Lakat',/lak(at|t)/,['bi','tc','po','pr','le','ra'],/sklek|vis|setnj/],
zapesce:['Zapešće ili šaka',/zapes|zglob\w* (sake|ruke)|sak[aeiu]|\bprst\w* (na )?ru|dlan/,['po','pr','tc','bi','ra','le'],/sklek|vis|setnj|plank|ab wheel|planinar|bucic|sipk|kettlebell/],
vrat:['Vrat',/\bvrat/,['ra','le'],/iznad glave|slijeg|sipkom|trbusnjaci/],
kuk:['Kuk ili prepone',/kuk|prepon/,['kv','lo','gl'],/cucanj|iskorak|mrtvo|podizanje nogu|podizanje koljena|planinar/],
glezanj:['Gležanj ili stopalo',/glez|stopal|peta|petu|ahil|noz\w* prst/,['li','kv','gl','lo'],/cucanj|iskorak|preskak|poskoc|setnj|planinar|stojeci|mrtvo/],
gornja:['Gornji dio leđa',/led[aj]|lopatic/,['le','ra'],/zgib|veslanj|mrtvo|setnj|iznad glave/],
loza:['Stražnja loža',/loz[aeiu]|natkoljen/,['lo','gl','kv'],/mrtvo|iskorak|cucanj|good/],
kvad:['Prednji dio bedra',/kvad|bedr/,['kv','gl'],/cucanj|iskorak/],
list:['List',/\blist|potkoljen/,['li','kv'],/preskak|poskoc|cucanj|iskorak|planinar/],
prsa:['Prsa ili rebra',/prs(a|n)|rebr/,['pr','tc','ra','tb'],/sklek|potisak|propadanj|pull/],
ruka:['Biceps ili triceps',/bicep|tricep|nadlak|podlak/,['bi','tc','po','le','pr'],/zgib|veslanj|setnj|vis/],
trbuh:['Trbuh',/trbu/,['tb','le','kv'],/mrtvo|cucanj|plank/],
ostalo:['Ostalo',/$^/,[],/$^/]};
