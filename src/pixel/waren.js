// Pixel-Grafiken für die langen Warenketten im Fürstenhof: Symbole der neuen Waren und Anbauten (als kleine Raster),
// Zeichen am Gebäude für jeden Anbau und die zweite Ernte auf Weide, Hügelland und Gebirge.
import { px, hash } from './core.js';
import * as S from './sprites.js';

const X = S.CELL_OX, Y = S.CELL_OY; // Zelle beginnt bei (6, 28) im 36 × 54 großen Bild

// Ein Bild als Raster: jede Zeile ein Text, jeder Buchstabe eine Farbe aus pal ('.' = leer)
function grid(g, x, y, rows, pal) {
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (pal[row[i]]) px(g, pal[row[i]], x + i, y + j, 1, 1); });
}
const WOOD = { b: '#8a5a32', B: '#c08548', L: '#ecc488', d: '#6e4422', s: '#7a828e', S: '#c8ccd6' };
const GOLD = { g: '#c08a10', G: '#f4c22a', Y: '#ffe680' };

// 9 × 9 Raster je Symbol
const ICONS = {
  // Beil mit Holzstiel (Wald roden)
  beil: [['.....h...', '.wSSSHs..', 'wWSSSHs..', 'wWSSSHs..', '.wSSSHs..', '.....H...', '.....H...', '.....H...', '.....d...'], { h: '#ecc488', H: '#b8783e', d: '#7a4a26', w: '#ffffff', W: '#e4eaf2', S: '#aab4c4', s: '#7a8494' }],
  // Fest: ein bunter Lampion
  feier: [['....k....', '..GGGGG..', '.RoRRRoR.', 'RRoRWRoRR', 'RYoYYYoYR', 'RRoRRRoRR', '.RoRRRoR.', '..GGGGG..', '...Y.Y...'], { k: '#6e4422', G: '#d8a020', R: '#e4523e', o: '#b83828', Y: '#ffd84a', W: '#ffb0a0' }],
  // Kalenderblatt mit rotem Rand und einem goldenen Tag
  kalender: [['.s.....s.', 'RsRRRRRsR', 'RRRRRRRRR', 'wwwwwwwww', 'wgwgwgwgw', 'wwwwwYYww', 'wgwgwYYgw', 'wwwwwwwww', 'ddddddddd'], { s: '#c8ccd6', R: '#d8463a', w: '#fff8e8', g: '#a89878', Y: '#f4a82a', d: '#c8b088' }],
  // Holzeimer voll Milch
  milch: [['..sssss..', '.s.....s.', 'sWWWWWWWs', 'dWWWWWwwd', 'bBLBBBBBd', 'bBLBBBBBd', '.SSSSSSs.', '.bBLBBBd.', '..bBBBd..'], { ...WOOD, W: '#ffffff', w: '#dfe6ee' }],
  // Sandhaufen mit Schaufel
  sand: [['.......bb', '......bb.', '...h.bb..', '..hyyb...', '..hyyyy..', '.hyyayyo.', '.hyyyyyo.', 'hyyayyayo', 'oooooooo.'], { b: '#8a5a32', h: '#fff2c0', y: '#ecd088', a: '#cda860', o: '#b48c48' }],
  // grüner Edelstein mit einem kleinen rosa daneben
  edel: [['..hhhhh..', '.hHggggd.', 'hHHgggddd', 'gggggdddd', '.gHggddd.', '..gHgdd..', '...gdd.p.', '....d.pPq', '.......q.'], { h: '#d0ffd8', H: '#8af0a0', g: '#34c060', d: '#1c7c40', p: '#ffb0dc', P: '#f060b0', q: '#a82c74' }],
  // ein Stück Käse mit Löchern
  kaese: [['......yyy', '....yyYYY', '..yyYYYYY', 'yyYYYYYYY', 'oooooooo'.padEnd(9, 'o'), 'YYhhYYYYY', 'YYhhYYhYY', 'YYYYYYYYh', 'oooooooo'.padEnd(9, 'o')], { y: '#fff2b0', Y: '#ffd85a', o: '#d89a20', h: '#c0801a' }],
  // Torte mit Sahne und Kirsche
  kuchen: [['....r....', '...rRr...', '.WWWWWWW.', 'WWWWWWWWw', 'WpWppWppw', 'pppppppPP', 'bBBBBBBbb', 'WWWWWWWww', 'bbbbbbbbb'], { r: '#ff8a78', R: '#d8262e', W: '#ffffff', w: '#e0d4d8', p: '#f79ac0', P: '#c85a8c', b: '#a8642c', B: '#e0a058' }],
  // stehendes Fass
  fass: [['..LLLLL..', '.bBLBBBd.', 'SSSSSSSSs', 'bBLBBbBBd', 'bBLBBbBBd', 'bBLBBbBBd', 'SSSSSSSSs', '.bBLBBBd.', '..ddddd..'], WOOD],
  // Fass mit Schaum und einem Krug davor
  fassbier: [['.WWWWWw..', 'WWWWWWWw.', 'bBLBBBBd.', 'SSSSSSSs.', 'bBLBWWWWw', 'bBLBaAAoe', 'SSSSaAAoe', '.bBLaAAoe', '..ddaAAo.'], { ...WOOD, W: '#ffffff', w: '#dcd8d0', a: '#f8d060', A: '#e8a838', o: '#b06a10', e: '#c8c4bc' }],
  // roter Teppich mit Muster und Fransen
  teppich: [['f.f.f.f.f', 'RRRRRRRRR', 'RyyyyyyyD', 'RyrrbrryD', 'RyrbybryD', 'RyrrbrryD', 'RyyyyyyyD', 'DDDDDDDDD', 'f.f.f.f.f'], { f: '#f8ecd0', R: '#d8463a', D: '#8e2a22', r: '#b0342c', y: '#ffd05a', b: '#4a72d0' }],
  // Prachtkleid: lila mit Gold
  pracht: [['..PG.GP..', '.PPPGPPp.', 'WPPPGPPpW', '...PGp...', '..YGGGg..', '..PPGPp..', '.PPPYPPp.', '.PYPPPYp.', 'GGGGGGGGg'], { ...GOLD, P: '#a060d8', p: '#6e3aa4', W: '#f4c49c' }],
  // glasierte Vase, weiß und blau
  fein: [['..BBBBB..', '...WWw...', '..WWWWw..', '.WWbWbWw.', '.WbBbBbw.', '.WWbWbWw.', '..WWWww..', '...bbb...', '..GGGGg..'], { ...GOLD, W: '#ffffff', w: '#c8d4ea', b: '#3e74e0', B: '#2a4eac' }],
  // Truhe mit Beschlägen und Schloss
  truhe: [['.LLLLLLL.', 'LSBBBBBSd', 'BSBBBBBSd', 'BSBBBBBSd', 'dddGGGddd', 'BSBGgGBSd', 'BSBBGBBSd', 'BSBBBBBSd', 'ddddddddd'], { ...WOOD, ...GOLD }],
  // Zahnrad aus Messing
  raedchen: [['...hHm...', '.h.HHm.M.', '..hHHmM..', 'hHH...MMd', 'HHm...MMd', 'mHm...MMd', '..mmMMd..', '.m.MMd.d.', '...Mdd...'], { h: '#fff0c0', H: '#ffcf70', m: '#eda848', M: '#d88c34', d: '#b06c24' }],
  // Harnisch
  ruestung: [['WW.....SS', 'WSS...SSs', 'WSSSGSSSs', '.WSSGSSs.', '.WSSGSSs.', '..WSSSs..', '..GGGGg..', '..WSSSs..', '.WS...Ss.'], { ...GOLD, W: '#ffffff', S: '#b8c0ce', s: '#6e7684' }],
  // Diadem mit rosa Stein
  diadem: [['....p....', '...pPq...', 'b...q...b', 'G..YGg..g', 'YG.YGg.Gg', '.YGYGgGg.', '.YbGPGbg.', '..YGGGg..', '.........'], { ...GOLD, p: '#ffc0e4', P: '#f060b0', q: '#a82c74', b: '#4ab0f8' }],
  // Glasflasche und kleines Glas
  glas: [['..kk.....', '..cC.....', '..cC.....', '.cCCe....', 'cWCCCe...', 'cWCCCeccc', 'cWCCCeWCe', 'cWCCCeWCe', '.eeee.eee'], { k: '#c08548', c: '#c8f4ff', C: '#7cd0ee', W: '#ffffff', e: '#3a8cb4' }],
  // Fenster mit Sprossen
  fenster: [['..BBBBB..', '.BcCBcCd.', 'BWcCBWcCd', 'BcCCBcCCd', 'BBBBBBBBd', 'BWcCBWcCd', 'BcCCBcCCd', 'BcCCBcCCd', 'ddddddddd'], { B: '#c08548', d: '#7a4a24', c: '#a4e4fa', C: '#62bce4', W: '#ffffff' }],
  // Standuhr
  standuhr: [['...LBb...', '..LBBBb..', '.LBWWWBb.', '.BWWkWWb.', '.BWWkkWb.', '.LBWWWBb.', '..BdGdb..', '..BdGdb..', '.LBBYBBb.'], { ...WOOD, ...GOLD, W: '#fffaf0', k: '#20180f', b: '#6e4422' }],
  // Königsmahl: Käse und Bier auf einer Silberplatte, darüber die Krone
  mahl: [['G.G.G.WWW', 'YGGGg.WWW', 'YrGrg.aAo', '......aAo', '..yyy.aAo', 'yyYYYoaAo', 'YYhYYoaAo', 'ooooo....', 'SSSSSSSSs'], { ...GOLD, r: '#e8343a', y: '#fff2b0', Y: '#ffd85a', h: '#c0801a', o: '#d89a20', W: '#ffffff', a: '#f8d060', A: '#e0982a', S: '#e8ecf4', s: '#8e96a4' }],
  // ---- Hofwaren und Meisterwerke ----
  // rote Kutsche
  kutsche: [['..LLLLL..', '.RRRRRRD.', '.RWcRWcD.', '.RccRccD.', 'LRRRRRRDL', '.DDDDDDD.', '.dbd.dbd.', 'dbGbdbGbd', '.dbd.dbd.'], { ...WOOD, G: '#f4c22a', R: '#e4523e', D: '#96281c', W: '#ffffff', c: '#a4e4fa' }],
  // gedeckte Tafel mit Leuchter und Kelchen
  tafel: [['..o.o.o..', '..G.G.G..', 'Y.GGGGG.Y', 'g...G...g', 'WWWWWWWWW', 'WrWWrWWrw', 'wWwwWwwWw', 'dww...wwd', 'd.......d'], { ...GOLD, o: '#ff9a30', W: '#ffffff', w: '#d8d0dc', r: '#d8263e', d: '#6e4422' }],
  // Ritterhelm mit rotem Federbusch
  ritter: [['...rRRR..', '..rRRRRR.', '..WSSSRR.', '.WSSSSsRD', '.WkkkkkRD', '.WSSSSs.D', '.WSkSks..', '..SSSs...', '.GGGGGg..'], { ...GOLD, r: '#ff8a78', R: '#e4342e', D: '#9c1c1c', W: '#ffffff', S: '#b8c0ce', s: '#6e7684', k: '#20202a' }],
  // offene Truhe voller Gold
  schatz: [['.LLLLLLL.', 'LbbbbbbbB', 'bbYGbGYbB', 'bYGpYGYcb', 'YGYGGYGGY', 'dddGGGddd', 'BSBGgGBSd', 'BSBBGBBSd', 'ddddddddd'], { ...WOOD, ...GOLD, b: '#6e4422', p: '#f060b0', c: '#4ab0f8' }],
  // Braten auf Silberplatte mit Trauben
  bankett: [['......WW.', '......hW.', '..hhhhA..', '.hHAAAAo.', 'hHAAAAAov', 'hAAAAAovV', 'rRAAAovVv', 'SSSSSSSSS', '.sssssss.'], { h: '#f8c078', H: '#ffe4b0', A: '#cc7c30', o: '#8e4e16', W: '#ffffff', r: '#ff8a78', R: '#d8262e', v: '#a060d8', V: '#6e3aa4', S: '#e8ecf4', s: '#8e96a4' }],
  // Krone mit rotem Samt und Hermelin
  kronen: [['....G....', '...GYG...', 'G.rrGrr.G', 'YGrrGrrGg', 'YGrRGRrGg', 'YGGRGRGGg', 'GpGGcGGpg', 'YYYYYYYYg', 'WWkWWkWWk'], { ...GOLD, r: '#f04a5a', R: '#a81a30', p: '#f060b0', c: '#4ab0f8', W: '#ffffff', k: '#3a3038' }],
  // Turm mit Uhr
  turmuhr: [['....G....', '...rRD...', '..rRRRD..', '.rRRRRRD.', '.LWWkWWs.', '.LWWkkWs.', '.LWWWWWs.', '.LSSdSSs.', '.LSSdSSs.'], { G: '#f4c22a', r: '#8ab6f6', R: '#5c8ae0', D: '#2a427e', L: '#ffffff', W: '#fffaf0', k: '#20180f', S: '#c8ccd6', s: '#7a828e', d: '#6e4422' }],
  // goldene Kutsche mit Krone
  hofkutsche: [['..G.Y.G..', '..GGGGG..', '.bBBBBBD.', 'GBWcBWcDG', 'GBccBccDG', '.GGGGGGg.', '.gYg.gYg.', 'gYDYgYDYg', '.gYg.gYg.'], { ...GOLD, b: '#8ab6f6', B: '#4a72d0', D: '#2e4e9c', W: '#ffffff', c: '#a4e4fa' }],
  // Thron
  thron: [['..G.Y.G..', '..YGYGg..', '..GrRRg..', '..GrRRg..', '..GRRRg..', 'YGGRRRGGg', 'GGrrRRRGg', 'G.GGGGG.g', 'G.g...g.g'], { ...GOLD, r: '#ff7a80', R: '#d8263e' }],
  // Warenbuch: Kiste voller bunter Waren
  waren: [['.rr..bb..', 'rRRrbBBb.', 'rRRyyBBgg', 'RRyYYyGGg', 'LLLLLLLLL', 'wwwwwwwwd', 'LLLLLLLLd', 'wwwwwwwwd', 'ddddddddd'], { r: '#ff9a88', R: '#e8443a', b: '#8ab0f0', B: '#4a72d0', y: '#fff0a0', Y: '#ffd05a', g: '#4f9a3a', G: '#7cc65a', L: '#ecc488', w: '#c08548', d: '#8a5a32' }],
  // ---- Waren aus dem Forschungsbaum ----
  // Honigtopf
  honig: [['..LLLLL..', '..BBBBB..', '.cYYYYYc.', 'cYhYAAAAc', 'cYhYAAAAc', 'cYYAAAAoc', 'cYAAAAooc', '.cAAAooc.', '..ccccc..'], { L: '#ecc488', B: '#c08548', c: '#8a5a20', Y: '#ffe07a', h: '#fff8d0', A: '#f4ac28', o: '#d07c14' }],
  // blaue Flachsblüten
  flachs: [['.b...b.b.', 'bBb.bBbBb', '.b.b.b.b.', '.g.bBg.g.', '..g.b.g..', '..g.g.g..', '...ggg...', '...yYo...', '..gg.gg..'], { b: '#7aa8ff', B: '#fff0a0', g: '#5a9a3a', y: '#f8e0a0', Y: '#e0b860', o: '#b88a38' }],
  // Fisch
  fisch: [['.........', '...ddd...', '..dBBBd.d', '.dbBBBBdB', 'dWkbBBBBB', 'dWWbbBBdB', '.dWWWbd.d', '..dddd...', '.........'], { d: '#2a5a86', B: '#5a9cd0', b: '#8ac4ea', W: '#e8f6ff', k: '#14202c' }],
  // drei Kerzen
  kerzen: [['.o.......', '.y...o...', 'oYo..y.o.', '.k..oYoy.', 'WWw..koYo', 'WWw.WWwk.', 'WWw.WWwWw', 'WWw.WWwWw', 'sssssssss'], { o: '#ff9a30', y: '#ffe680', Y: '#fff8d0', k: '#4a3020', W: '#fff2d0', w: '#e0c490', s: '#a86c38' }],
  // Laterne
  laterne: [['...ddd...', '..d...d..', '..dSSSd..', '.dSSSSSd.', '.dyYoYyd.', '.dyoOoyd.', '.dyYOYyd.', '.dSSSSSd.', '..ddddd..'], { d: '#3a3440', S: '#8a8694', y: '#ffd860', Y: '#fff4b8', o: '#ffa838', O: '#ff7a20' }],
  // Lebkuchenherz mit Zuckerguss
  lebkuchen: [['.bb...bb.', 'bBBb.bBBb', 'bWBBbBBWb', 'bBrBWBrBb', 'bBBWrWBBb', '.bWBWBWb.', '..bBrBb..', '...bWb...', '....b....'], { b: '#6e3a18', B: '#a8602c', W: '#ffffff', r: '#e8343a' }],
  // Humpen Met
  met: [['.WWWWw...', 'WWWWWWw..', 'aAAAAooo.', 'aYAAAo.o.', 'aYAAAo.o.', 'aYAAAooo.', 'aAAAAo...', 'aAAAAo...', 'ooooooo..'], { W: '#ffffff', w: '#e8dcc0', a: '#f8c850', A: '#e89a24', Y: '#fff0a8', o: '#8a5a20' }],
  // Räucherfisch mit Rauch
  raeucher: [['..g...g..', '.g...g...', '..g...g..', '...ooo...', '.ohhAAo.o', 'okAAAAAoA', 'oAAAAAAAA', '.oAAAAo.A', '..oooo..o'], { g: '#d8d4dc', o: '#6a3210', A: '#c87a2c', h: '#f4bc68', k: '#20140c' }],
  // dampfende Pastete
  pastete: [['...g.g...', '..g.g....', '..hhhhh..', '.hHHdHHo.', 'hHdHHHdHo', 'oHHHdHHHo', 'SoooooooS', '.WWWWWWw.', '..wwwww..'], { g: '#d8d4dc', h: '#ffe0a0', H: '#eeb050', d: '#b06c24', o: '#a8601c', S: '#dfe6ee', W: '#ffffff', w: '#b8c4d4' }],
  // gefaltetes Leinen
  leinen: [['.hhhhhhh.', 'hWWWWWWWo', 'hbWbWbWbo', 'hWWWWWWWo', 'ooooooooo', 'hWWWWWWWo', 'hbWbWbWbo', 'hWWWWWWWo', '.ooooooo.'], { h: '#ffffff', W: '#f4ecd8', o: '#b8a684', b: '#4a84e0' }],
  // gefütterter Stiefel
  stiefel: [['.WWWW....', '.rRRR....', '.rRRD....', '.rRRD....', '.rRRDWWW.', '.rRRRRRRD', '.rRRRRRRD', 'kkkkkkkkk', '.........'], { W: '#fff4e0', r: '#e07858', R: '#b84a38', D: '#7e2a22', k: '#4a2e1c' }],
  // beschriebenes Blatt
  papier: [['.hhhhhh..', '.hWWWWoo.', '.hWbbWWoo', '.hWWWWWWo', '.hWbbbbWo', '.hWWWWWWo', '.hWbbbWWo', '.hWWWWWWo', '..ooooooo'], { h: '#ffffff', W: '#f8f0dc', b: '#8a7a68', o: '#c8b898' }],
  // zwei Bücher
  buecher: [['.gGGGGGd.', 'gGYYYGGdw', 'gGGGGGGdw', 'dddddddww', '.rRRRRRRD', 'rRRYYRRDw', 'rRRRRRRDw', 'DDDDDDDww', '.wwwwwww.'], { g: '#8ad07a', G: '#3e8a48', d: '#1e5a30', Y: '#ffd85a', r: '#ff9a88', R: '#c83a34', D: '#7e1e20', w: '#f0e4c8' }],
  // Laute
  laute: [['.......dd', '......dB.', '.....dB..', '..hhdB...', '.hHHBHo..', 'hHHkkHHo.', 'hHHkkHHo.', '.hHHHHo..', '..oooo...'], { d: '#4a2e1c', B: '#8a5a32', h: '#ffdc98', H: '#e0a050', o: '#9a5c20', k: '#3a2010' }],
  // Brille
  brille: [['.........', '.........', '.GG...GG.', 'GcWG.GcWG', 'GcCcGcCcG', 'gcCg.gcCg', '.gg...gg.', '.........', '.........'], { g: '#c08a10', G: '#f4c22a', c: '#a4e4fa', C: '#62bce4', W: '#ffffff' }],
  // ---- Mit Wasserkraft ----
  // zwei blaue Stahlbarren und ein Funke
  feinstahl: [['......Y..', '.....YWY.', '..hhhhYh.', '.hHHHHHHd', 'hHHHHHHdd', 'bBBBBBBdd', 'hhhhhhhhd', 'hHHHHHHHd', 'bbbbbbbbb'], { h: '#eef6ff', H: '#9cb8dc', B: '#6e8cb4', b: '#3e5880', d: '#3e5880', Y: '#ffd84a', W: '#ffffff' }],
  // Hammer und Zange gekreuzt, aus Stahl mit Goldband
  stahlw: [['hHHHH..b.', 'HHHHHbbH.', 'dddddHH..', '...wbHd..', '..wwHGd..', '..bHdGw..', '.bHd..ww.', 'bHd....ww', '.d......o'], { h: '#ffffff', H: '#9cb8dc', d: '#3e5880', b: '#d8e8fa', w: '#c08548', o: '#8a5a32', G: '#f4c22a' }],
  // Ölkrug mit goldenem Tropfen
  oel: [['.ccc.....', '.cYc..Y..', 'hCCCo.Y..', 'hCCCCoYYY', 'hCYYCoYYY', 'hCYYCoGYG', 'hCCCCo.G.', '.CCCo....', '.oooo....'], { c: '#8a5224', h: '#eab47c', C: '#c07c40', o: '#7a4620', Y: '#f8d040', G: '#c8940e' }],
  // Stück Seife mit Schaum und Blasen
  seife: [['.w...bb..', 'wWw.bWcb.', '.w..bccb.', '..www.bb.', '.wWWWWww.', 'gGGGGGGGd', 'gGHHHHGGd', 'gGGGGGGGd', '.ddddddd.'], { w: '#dff4ff', W: '#ffffff', b: '#8ad0f4', c: '#c8ecff', g: '#eaffc8', G: '#b4dc7c', H: '#8ab850', d: '#6a9438' }],
  // ---- Zeichen im Forschungsbaum ----
  // Herz (Gunst des Königs), voll und leer
  herz: [['.rr...rr.', 'rhRr.rRRr', 'rhRRRRRRd', 'rRRRRRRRd', 'rRRRRRRRd', '.rRRRRRd.', '..rRRRd..', '...rRd...', '....d....'], { r: '#f0505a', R: '#d8263e', h: '#ffc0c0', d: '#8e1428' }],
  herzleer: [['.aa...aa.', 'abba.abba', 'abbbabbba', 'abbbbbbba', 'abbbbbbba', '.abbbbba.', '..abbba..', '...aba...', '....a....'], { a: '#9a8468', b: '#d8c8a4' }],
  // Pflaster: graue Steine auf dem Weg
  pflaster: [['.WSS.WSs.', 'WSSs.SSss', '.ss...ss.', 'WSs.WSSs.', 'SSss.SSss', '.ss...ss.', '.WSS.WSs.', 'WSSs.SSss', '.ss...ss.'], { W: '#f0f2f6', S: '#b8bec8', s: '#787e8a' }],
  // Schlitten mit roten Decken
  schlitten: [['.........', 'B......RR', 'B.rrrrrRR', 'BrRRRRRRD', 'BLLLLLLLd', '.b..b..b.', 'sb..b..b.', 'sSSSSSSSS', '.sssssss.'], { ...WOOD, r: '#ff8a78', R: '#d8463a', D: '#8e2a22' }],
  // Wasserrad mit Speichen im Bach
  wasserrad: [['...LLL...', '.BL.B.Lb.', '.L..B..b.', 'L...B...b', 'LBBBSBBBb', 'L...B...b', '.B..B..b.', 'aAbB.BbaA', 'AaaAbbAaa'], { ...WOOD, a: '#9ad6ff', A: '#3a8ad8' }],
  // Pflug für die Dreifelderwirtschaft und Sense
  pflug: [['b......b.', 'Bb....Bb.', '.Bb..Bb..', '..BbBb...', '.LBBBBBL.', '...bSb...', '..wSSs...', '.wSSs....', 'wSs......'], { ...WOOD, w: '#ffffff' }],
  // Bibel der Chronik: Feder und Tinte
  feder: [['.......ww', '.....wWWh', '....wWWh.', '...wWWh..', '..wWWh...', '..WWh....', '.bh..KKK.', 'b...KKkKK', '....KKKKK'], { w: '#ffffff', W: '#dce8fa', h: '#8aa4d0', b: '#6e4422', K: '#2a3a6a', k: '#8ab0f0' }],
  // Anbauten: Schwungrad, Sparkammer (Waage), Meisterstube (Stern auf Schild)
  rad: [['..bBBBb..', '.B..B..d.', 'b...B...d', 'B...B...d', 'BBBBGBBBd', 'B...B...d', 'b...B...d', '.d..B..d.', '..ddddd..'], { ...WOOD, ...GOLD }],
  spar: [['....G....', 'YGGGGGGGg', 'G...G...G', 'G...G...G', 'GGG.G.GGG', '.g..G..g.', '....G....', '...YGg...', '..YGGGg..'], GOLD],
  meister: [['RRRRRRRRD', 'RRRRYRRRD', 'RRRYGYRRD', 'RYYGGGYYD', 'RRYGGGgRD', 'RRYGgGgRD', 'RRgRRRgRD', '.DRRRRRD.', '...DDD...'], { ...GOLD, R: '#d8463a', D: '#8e2a22' }],
};
export const WAREN_ICONS = new Set(Object.keys(ICONS));
export function drawWare(g, o, name) { if (ICONS[name]) grid(g, o, o, ...ICONS[name]); }

// Farbe des Korbinhalts
export const WAREN_FILL = {
  milch: '#ffffff', sand: '#ecd088', edel: '#34c060', kaese: '#ffd85a', kuchen: '#f79ac0', fass: '#8a5a32', fassbier: '#f8d060', teppich: '#b0342c', pracht: '#a060d8',
  fein: '#6a9af0', truhe: '#a86c38', raedchen: '#d08a34', ruestung: '#b8c0ce', diadem: '#f060b0', glas: '#7cd0ee', fenster: '#a4e4fa', standuhr: '#c08548',
  honig: '#f4ac28', flachs: '#7aa8ff', fisch: '#5a9cd0', kerzen: '#fff2d0', laterne: '#ffd860', lebkuchen: '#a8602c', met: '#f8c850', raeucher: '#c87a2c', pastete: '#eeb050',
  leinen: '#f4ecd8', stiefel: '#b84a38', papier: '#f8f0dc', buecher: '#3e8a48', laute: '#e0a050', brille: '#a4e4fa',
  feinstahl: '#9cb8dc', stahlw: '#6e8cb4', oel: '#f8d040', seife: '#b4dc7c',
  kutsche: '#e4523e', tafel: '#ffffff', ritter: '#b8c0ce', schatz: '#f4c22a', bankett: '#cc7c30', kronen: '#f4c22a', turmuhr: '#5c8ae0', hofkutsche: '#4a72d0', thron: '#d8263e',
};

// ---------- Anbau am Gebäude ----------
// Kleines Zeichen links vorn am Haus. o = Bild der Zelle (36 × 54)
export function addonArt(o, id) {
  const x = X - 3, y = Y + 14;
  if (id === 'rad') {
    // großes Holzrad an der Hauswand
    grid(o, x, y, ['...LLL...', '.LB.B.Bd.', '.B..B..d.', 'L...B...d', 'LBBBGBBBd', 'L...B...d', '.B..B..d.', '.dB.B.Bd.', '...ddd...'], { ...WOOD, ...GOLD });
    px(o, WOOD.d, x + 3, y + 9, 1, 2); px(o, WOOD.d, x + 5, y + 9, 1, 2);
  } else if (id === 'spar') {
    // kleiner Speicher auf Stelzen
    grid(o, x, y - 1, ['....r....', '..rRRRr..', '.rRRRRRr.', 'rRRRRRRRD', '.LBBBBBd.', '.LBdddBd.', '.LBdddBd.', '.LBBBBBd.', '.d.....d.', '.d.....d.', '.d.....d.'], { ...WOOD, r: '#8ada6a', R: '#4f9a3a', D: '#2e6a24' });
  } else if (id === 'meister') {
    // goldener Stern auf rotem Banner
    px(o, WOOD.d, x + 1, y - 7, 1, 18); px(o, GOLD.G, x + 1, y - 9, 1, 2);
    grid(o, x + 1, y - 6, ['LBBBBBBd', 'RRRRRRRD', 'RRRYRRRD', 'RYYGYYRD', 'RRYGGRRD', 'RRYRgRRD', 'RRRRRRRD', 'DRRRRRD.', '.DRRRD..', '..DDD...'], { ...WOOD, ...GOLD, R: '#d8463a', D: '#8e2a22' });
  }
}

// ---------- Zweite Ernte ----------
function cow(o, x, y) {
  grid(o, x, y - 8, ['h.h......', 'WWWwwwww.', 'kWWWkkWWt', 'pp.WkkWkt', '...WWWkk.', '...wwwuw.', '...s...s.', '...s...s.'], { h: '#e8d8b0', W: '#ffffff', w: '#d8d8de', k: '#3a3038', p: '#f4a8a8', t: '#3a3038', u: '#f4a8a8', s: '#8a8a92' });
}
function can(o, x, y) { grid(o, x, y - 6, ['.SS.', '.ss.', 'WSSs', 'WSSs', 'WSSs', 'SSss'], { W: '#ffffff', S: '#c8ccd6', s: '#7a828e' }); }
function gem(o, x, y, a, b, c) { grid(o, x, y - 5, ['.ab.', 'aabb', 'aabc', '.bc.', '.c..'], { a, b, c }); }
function hive(o, x, y) { grid(o, x, y - 10, ['...hyy...', '..hyyyo..', '.aaaaaab.', '.hyyyyyo.', 'aaaaaaabb', 'hhyyyyyoo', 'aaakkkabb', 'hhykkkyoo', 'aaaaaaabb', 'hhyyyyyoo'], { h: '#ffeeb4', y: '#f4c860', o: '#c08830', a: '#d49c3c', b: '#9a6820', k: '#2e1a0c' }); }
const FISH = { B: '#5a9cd0', b: '#8ac4ea', W: '#e8f6ff', w: '#b8dcf4', k: '#14202c', d: '#2a5a86' };
export function altArt(o, good) {
  if (good === 'milch') {
    cow(o, X + 12, Y + 13); cow(o, X + 2, Y + 21);
    can(o, X + 14, Y + 24); can(o, X + 19, Y + 25);
  } else if (good === 'sand') {
    // Sandgrube mit Eimer und Schaufel
    grid(o, X + 1, Y + 14, ['......hhhh......', '...hhhyyyyhh....', '..hyyyyyayyyhh..', '.hyyyayyyyyyyyo.', 'hyyyyyyyyyayyyyo', 'hyayyyyayyyyyayo', '.oyyyyyyyyyyyyo.', '..oooooooooooo..'], { h: '#fff2c0', y: '#ecd088', a: '#cda860', o: '#a88040' });
    px(o, WOOD.B, X + 12, Y + 7, 1, 9); px(o, WOOD.b, X + 11, Y + 6, 3, 1); px(o, WOOD.S, X + 11, Y + 14, 3, 3);
    grid(o, X + 17, Y + 18, ['.yyy.', 'LBBBd', 'LBBBd', 'SSSSs', '.BBd.'], { ...WOOD, y: '#ecd088' });
  } else if (good === 'honig') {
    // zwei runde Bienenkörbe auf einer Bank und Bienen, die herumschwirren
    px(o, WOOD.L, X + 1, Y + 22, 22, 1); px(o, WOOD.B, X + 1, Y + 23, 22, 1); for (const a of [X + 2, X + 20]) { px(o, WOOD.b, a, Y + 24, 2, 2); px(o, WOOD.d, a + 1, Y + 24, 1, 2); }
    hive(o, X + 2, Y + 22); hive(o, X + 13, Y + 22);
    for (const [a, b] of [[9, 9], [15, 7], [21, 10], [0, 12]]) { px(o, '#ffffff', X + a, Y + b - 1, 2, 1); px(o, '#ffd84a', X + a, Y + b, 1, 1); px(o, '#3a2410', X + a + 1, Y + b, 1, 1); }
  } else if (good === 'flachs') {
    // blaues Blütenfeld in Reihen, vorn ein paar gebundene Garben
    for (let r = 0; r < 4; r++) for (let i = 0; i < 20; i++) {
      const a = X + 2 + i, b = Y + 4 + r * 4, h = hash(a * 3 + r, b) % 7;
      px(o, h % 2 ? '#4f8f3c' : '#6cae4e', a, b + 1, 1, 3);
      if (i % 2 === r % 2) { px(o, h < 2 ? '#9cc0ff' : h < 5 ? '#5c90fa' : '#3c68d8', a, b - (h % 3 === 0 ? 1 : 0), 1, 2); if (h === 4) px(o, '#fff0a0', a, b, 1, 1); }
    }
    for (const a of [X + 3, X + 10, X + 17]) grid(o, a, Y + 18, ['b.B.b', 'BbBbB', '.ggg.', '.yYo.', 'rrrrr', '.yYo.', 'yyYoo'], { b: '#7aa8ff', B: '#b8d0ff', g: '#5a9a3a', y: '#f8e0a0', Y: '#e0b860', o: '#a87a30', r: '#a8643c' });
  } else if (good === 'fisch') {
    // ein großes Netz trocknet am Gestell, davor ein Korb voller Fische, und einer springt aus dem Wasser
    for (const a of [X, X + 13]) { px(o, WOOD.L, a, Y + 1, 1, 14); px(o, WOOD.b, a + 1, Y + 1, 1, 14); }
    px(o, WOOD.L, X - 1, Y + 2, 17, 1); px(o, WOOD.B, X - 1, Y + 3, 17, 1);
    for (let j = 0; j < 10; j++) for (let i = 0; i < 11; i++) { const u = (i + j) % 4 === 0 || (i - j + 20) % 4 === 0; if (j < 9 || i % 2) px(o, u ? '#fff4d8' : '#3e7ca8', X + 2 + i, Y + 4 + j, 1, 1); }
    for (const a of [3, 7, 11]) px(o, '#e0522e', X + a, Y + 13, 1, 2);
    grid(o, X + 15, Y + 7, ['...BB...', '..BBkB..', '.BBBWW..', 'bBBWW...', 'bBb.....', 'b.b.....'], FISH);
    grid(o, X + 3, Y + 17, ['..b...bB...', '.BBb.BBkB..', 'BBkBbBWWBb.', 'LLLLLLLLLLd', 'BdBdBdBdBdd', 'LBLBLBLBLBd', '.ddddddddd.'], { ...WOOD, b: '#8ac4ea', B: '#5a9cd0', k: '#14202c', W: '#e8f6ff', d: '#8a5a32' });
  } else if (good === 'edel') {
    // Edelsteine im Fels und eine volle Lore
    gem(o, X + 4, Y + 10, '#ffc0e4', '#f060b0', '#a82c74'); gem(o, X + 16, Y + 8, '#b4e8ff', '#3ea8f0', '#1e6ab0'); gem(o, X + 11, Y + 14, '#d0ffd8', '#34c060', '#1c7c40');
    grid(o, X + 13, Y + 17, ['.pP.gG.c.', 'pPqgGgcCC', 'LBBBBBBBd', '.LBBBBBd.', '.dddddddd', '..ss..ss.'], { ...WOOD, p: '#ffc0e4', P: '#f060b0', q: '#a82c74', g: '#8af0a0', G: '#34c060', c: '#b4e8ff', C: '#3ea8f0' });
  }
}
