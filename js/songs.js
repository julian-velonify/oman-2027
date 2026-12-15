// Lieder laufen im Hintergrund reihum. Sie kommen direkt von Wikimedia Commons und sind frei lizenziert.
const W = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/', P = 'https://commons.wikimedia.org/wiki/File:', BY = ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'], PD = ['Gemeinfrei', ''];
const f = (dir, n) => { const e = encodeURIComponent(n); return { src: `${W}${dir}/${e}/${e}.mp3`, page: P + e }; };
export const SONGS = [
  { id: 'sanaa', t: 'Sehnsucht nach Sanaa', ar: 'صنعاء الحنين', who: 'Hussein Moheb, Heritage Symphonies', from: 'Jemen, Konzert in Paris', lic: BY, ...f('7/7b', 'صنعاء_الحنين_-_Sana’a’s_Nostalgia.wav') },
  { id: 'fares', t: 'Mala ghounouzahabi', ar: '', who: 'Mohammed bin Fares', from: 'Bahrain, alte Schallplatte', lic: PD, ...f('9/98', 'Mohamed_El_Fares_Mala_ghounouzahabi,_1.ogg') },
  { id: 'tihama', t: 'Liebeslied aus der Tihama', ar: 'غزل تهامي', who: 'Abood Khawaja, Heritage Symphonies', from: 'Jemen', lic: BY, ...f('f/fb', 'غزل_تهامي_-_Tihama’s_Romance.wav') },
  { id: 'oman', t: 'Nacht am Wadi', ar: '', who: 'Für eure Reise gemacht', from: 'Ohne Gesang', src: 'audio/oman.m4a' },
  { id: 'dodah', t: 'Al-Dudahiya', ar: 'الدودحية', who: 'Ibrahim Alsharafi', from: 'Jemen, altes Volkslied', lic: BY, ...f('8/83', 'إغنية_الدودحية_-_من_التراث_اليمني.ogg') },
  { id: 'muwash', t: 'Muwaschschah', ar: '', who: 'Ahmed al-Musili', from: 'Irak, alte Schallplatte', lic: PD, ...f('4/40', 'Ahmed_al-Musili,_Muwashah_02.ogg') },
  { id: 'mawwal', t: 'Mawwal', ar: '', who: 'Ahmed al-Musili', from: 'Irak, alte Schallplatte', lic: PD, ...f('b/b3', 'Ahmed_al-Musili,_Mawwal.ogg') }
];
// Sender aus Oman, live. Nur Adresse, kein Mitschnitt.
export const LIVE = [
  { id: 'wisal', t: 'Al Wisal', who: 'Arabische Musik und Gespräche', from: 'Maskat, live', src: 'https://uk7.internet-radio.com/proxy/alwisal?mp=/stream' },
  { id: 'hala', t: 'Hala FM', who: 'Arabische Hits', from: 'Maskat, live', src: 'https://listen-halafm.sharp-stream.com/halafmmid.mp3' },
  { id: 'shabiba', t: 'Shabiba FM', who: 'Arabisch', from: 'Maskat, live', src: 'https://stream.shabiba.fm:9010/shabiba' },
  { id: 'hifm', t: 'Hi FM', who: 'Englische Charts', from: 'Maskat, live', src: 'https://listen-hifmtemp.sharp-stream.com/hifmmid.mp3' },
  { id: 'tfm', t: 'T FM', who: 'Englisch', from: 'Maskat, live', src: 'https://stream.timesofoman.fm:9018/tfm' }
].map(x => ({ ...x, live: 1 }));
