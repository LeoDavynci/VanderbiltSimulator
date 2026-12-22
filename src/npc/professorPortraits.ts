import type { Look } from "../player/character";

type PortraitLook = Readonly<Partial<Pick<Look, "female" | "skin" | "hairStyle" | "hair" | "glasses" | "faceShape" | "facialHair" | "hat" | "hatColor">>>;

// Avatar presets from the linked public portraits for Vanderbilt listings with at least 40 ratings.
// Keys are Rate My Professors profile IDs.
export const PROFESSOR_PORTRAITS: Readonly<Record<number, PortraitLook>> = {
  // Aaron Daniel, https://as.vanderbilt.edu/chemistry/bio/aaron-daniel
  2495595: { female: false, skin: 0, hairStyle: 8, hair: 3, glasses: 2, faceShape: 1 },
  // Adam List, https://as.vanderbilt.edu/chemistry/bio/adam-list
  195569: { female: false, skin: 1, hairStyle: 8, hair: 7, glasses: 2, faceShape: 1 },
  // Adam Meyer, https://as.vanderbilt.edu/jewish-studies/bio/adam-meyer/
  1099509: { female: false, skin: 1, hairStyle: 6, hair: 3, glasses: 2, faceShape: 2, facialHair: "beard" },
  // Adriane Seiffert, https://as.vanderbilt.edu/psychology/bio/adriane-seiffert
  597883: { female: true, skin: 0, hairStyle: 3, hair: 2, glasses: 0, faceShape: 2 },
  // Adugna Olani, https://as.vanderbilt.edu/economics/bio/adugna-olani/
  2464607: { female: false, skin: 7, hairStyle: 0, hair: 1, glasses: 0, faceShape: 1, facialHair: "goatee" },
  // Akos Ledeczi, https://engineering.vanderbilt.edu/bio/akos-ledeczi/
  1047798: { female: false, skin: 1, hairStyle: 7, hair: 2, glasses: 1, faceShape: 2, facialHair: "beard" },
  // Akram Aldroubi, https://as.vanderbilt.edu/math/bio/akram-aldroubi
  95983: { female: false, skin: 3, hairStyle: 1, hair: 1, glasses: 0, faceShape: 2 },
  // Alice Mark, https://as.vanderbilt.edu/math/bio/alice-mark
  2518113: { female: true, skin: 1, hairStyle: 1, hair: 2, glasses: 0, faceShape: 2 },
  // Alissa Hare, https://as.vanderbilt.edu/chemistry/bio/alissa-hare
  2051312: { female: true, skin: 0, hairStyle: 3, hair: 4, glasses: 0, faceShape: 1 },
  // Amanda Avona, https://as.vanderbilt.edu/neuroscience/bio/amanda-avona
  2945320: { female: true, skin: 1, hairStyle: 3, hair: 2, glasses: 1, faceShape: 1 },
  // Amanda Benson, https://as.vanderbilt.edu/biological-sciences/bio/amanda-benson
  773065: { female: true, skin: 1, hairStyle: 10, hair: 4, glasses: 0, faceShape: 2 },
  // Amarilis Ortiz, https://as.vanderbilt.edu/romance-languages/bio/amarilis-ortiz/
  1088231: { female: true, skin: 4, hairStyle: 5, hair: 7, glasses: 0, faceShape: 2 },
  // Amy Kauppila, https://engineering.vanderbilt.edu/bio/amy-kauppila/
  2091206: { female: true, skin: 1, hairStyle: 3, hair: 2, glasses: 0, faceShape: 2 },
  // Ana Andrade, https://as.vanderbilt.edu/economics/bio/anaregina-andrade
  397790: { female: true, skin: 3, hairStyle: 3, hair: 0, glasses: 0, faceShape: 1 },
  // Andrew Van Schaack, https://my.vanderbilt.edu/vanschaack/
  518989: { female: false, skin: 1, hairStyle: 8, hair: 7, glasses: 0, faceShape: 2 },
  // Annie Klyce, https://my.vanderbilt.edu/annieklyce/
  2952600: { female: true, skin: 1, hairStyle: 3, hair: 0, glasses: 2, faceShape: 2 },
  // Ariell Zimran, https://as.vanderbilt.edu/economics/bio/ariell-zimran
  2248083: { female: false, skin: 2, hairStyle: 0, hair: 2, glasses: 0, faceShape: 2, facialHair: "goatee" },
  // Ashleigh Maxcey, https://as.vanderbilt.edu/psychology/bio/ashleigh-maxcey
  2540192: { female: true, skin: 1, hairStyle: 10, hair: 4, glasses: 0, faceShape: 1 },
  // Bharat Bhuva, https://engineering.vanderbilt.edu/bio/bharat-bhuva/
  133390: { female: false, skin: 5, hairStyle: 8, hair: 1, glasses: 0, faceShape: 2 },
  // Brett Benson, https://as.vanderbilt.edu/political-science/bio/brett-benson
  911597: { female: false, skin: 1, hairStyle: 8, hair: 3, glasses: 0, faceShape: 2 },
  // Brian Griffith, https://transformationpartnersllc.com/our-team/brian-griffith/
  184748: { female: false, skin: 2, hairStyle: 8, hair: 0, glasses: 2, faceShape: 2 },
  // Bridget Rogers, https://engineering.vanderbilt.edu/bio/bridget-rogers/
  394071: { female: true, skin: 1, hairStyle: 10, hair: 5, glasses: 0, faceShape: 1 },
  // Brittany Chase, https://blair.vanderbilt.edu/bio/brittany-chase/
  2278304: { female: true, skin: 3, hairStyle: 3, hair: 0, glasses: 0, faceShape: 1 },
  // Brooke Ackerly, https://as.vanderbilt.edu/political-science/bio/brooke-ackerly
  392888: { female: true, skin: 1, hairStyle: 3, hair: 0, glasses: 2, faceShape: 1 },
  // Bruce Hughes, https://as.vanderbilt.edu/math/bio/bruce-hughes/
  198204: { female: false, skin: 1, hairStyle: 2, hair: 2, glasses: 2, faceShape: 1 },
  // Bruce Oppenheimer, https://as.vanderbilt.edu/political-science/bio/bruce-oppenheimer/
  178608: { female: false, skin: 1, hairStyle: 8, hair: 7, glasses: 2, faceShape: 2 },
  // Carl Johnson, https://as.vanderbilt.edu/biosci/bio/carl-johnson
  343225: { female: false, skin: 1, hairStyle: 7, hair: 7, glasses: 0, faceShape: 2, facialHair: "beard" },
  // Carmelo Rizzo, https://as.vanderbilt.edu/chemistry/bio/carmelo-rizzo
  198205: { female: false, skin: 2, hairStyle: 8, hair: 1, glasses: 0, faceShape: 1 },
  // Carrie Russell, https://as.vanderbilt.edu/political-science/bio/carrie-russell
  1202000: { female: true, skin: 1, hairStyle: 3, hair: 4, glasses: 0, faceShape: 2 },
  // Catherine McTamaney, https://peabody.vanderbilt.edu/bio/catherine-mctamaney/
  910593: { female: true, skin: 1, hairStyle: 3, hair: 3, glasses: 0, faceShape: 1 },
  // Celina Callahan-Kapoor, https://as.vanderbilt.edu/medicine-health-society/bio/celina-callahan-kapoor
  2212356: { female: true, skin: 2, hairStyle: 3, hair: 0, glasses: 0, faceShape: 1 },
  // Chalene Helmuth, https://as.vanderbilt.edu/romance-languages/bio/chalene-helmuth/
  319129: { female: true, skin: 1, hairStyle: 2, hair: 3, glasses: 0, faceShape: 2 },
  // Charles Singleton, https://as.vanderbilt.edu/biological-sciences/bio/charles-singleton
  338246: { female: false, skin: 2, hairStyle: 2, hair: 2, glasses: 0, faceShape: 1 },
  // Christina Rennhoff, https://as.vanderbilt.edu/economics/bio/christina-rennhoff
  1099362: { female: true, skin: 2, hairStyle: 3, hair: 0, glasses: 0, faceShape: 1 },
  // Clint Hendrix, https://as.vanderbilt.edu/romance-languages/bio/clint-hendrix/
  954024: { female: false, skin: 1, hairStyle: 1, hair: 3, glasses: 0, faceShape: 2 },
  // Craig Tainter, https://as.vanderbilt.edu/chemistry/bio/craig-tainter
  2217090: { female: false, skin: 1, hairStyle: 7, hair: 0, glasses: 0, faceShape: 2, facialHair: "beard" },
  // Cynthia Brame, https://as.vanderbilt.edu/biological-sciences/bio/cynthia-brame
  1858751: { female: true, skin: 1, hairStyle: 10, hair: 2, glasses: 0, faceShape: 2 },
  // Cynthia Wasick, https://as.vanderbilt.edu/romance-languages/bio/cynthia-wasick/
  397786: { female: true, skin: 1, hairStyle: 3, hair: 0, glasses: 0, faceShape: 1 },
  // Daniel Arena, https://engineering.vanderbilt.edu/bio/daniel-arena/
  2197326: { female: false, skin: 2, hairStyle: 8, hair: 0, glasses: 0, faceShape: 2, facialHair: "mustache" },
  // Daniel Levin, https://peabody.vanderbilt.edu/bio/daniel-levin/
  956608: { female: false, skin: 2, hairStyle: 7, hair: 0, glasses: 2, faceShape: 1 },
  // Daniel Solomon, https://as.vanderbilt.edu/classical-religious/bio/daniel-solomon/
  308055: { female: false, skin: 1, hairStyle: 8, hair: 3, glasses: 0, faceShape: 2 },
  // David Lewis, https://peabody.vanderbilt.edu/bio/david-lewis/
  1485139: { female: false, skin: 1, hairStyle: 8, hair: 2, glasses: 2, faceShape: 2 },
  // David Schlundt, https://as.vanderbilt.edu/psychology/bio/david-schlundt
  780962: { female: false, skin: 0, hairStyle: 7, hair: 7, glasses: 2, faceShape: 2, facialHair: "beard" },
  // David Weintraub, https://as.vanderbilt.edu/physics-astronomy/bio/david-weintraub/
  141535: { female: false, skin: 1, hairStyle: 6, hair: 7, glasses: 2, faceShape: 2, facialHair: "beard" },
  // David Wright, https://as.vanderbilt.edu/chemistry/bio/david-wright
  308476: { female: false, skin: 1, hairStyle: 8, hair: 3, glasses: 0, faceShape: 2 },
  // Diana Weymark, https://as.vanderbilt.edu/economics/bio/diana-weymark/
  594971: { female: true, skin: 1, hairStyle: 10, hair: 2, glasses: 0, faceShape: 1 },
  // Doug Hardin, https://as.vanderbilt.edu/math/bio/doug-hardin
  130149: { female: false, skin: 1, hairStyle: 7, hair: 7, glasses: 2, faceShape: 2 },
  // Elisabeth Sandberg, https://as.vanderbilt.edu/psychology/bio/elisabeth-sandberg
  543908: { female: true, skin: 1, hairStyle: 7, hair: 2, glasses: 0, faceShape: 2 },
  // Elizabeth Covington, https://as.vanderbilt.edu/english/bio/elizabeth-covington
  1628034: { female: true, skin: 2, hairStyle: 5, hair: 0, glasses: 0, faceShape: 1 },
  // Eric Schechter, https://as.vanderbilt.edu/math/bio/eric-schechter/
  125014: { female: false, skin: 1, hairStyle: 3, hair: 7, glasses: 0, faceShape: 1, facialHair: "beard" },
  // Frank Robinson, https://as.vanderbilt.edu/history/bio/w-frank-robinson/
  272764: { female: false, skin: 1, hairStyle: 0, hair: 0, glasses: 0, faceShape: 2, facialHair: "goatee" },
  // Gabriel Briggs, https://as.vanderbilt.edu/english/bio/gabriel-briggs
  1397356: { female: false, skin: 1, hairStyle: 1, hair: 7, glasses: 0, faceShape: 2 },
  // Georgene Troseth, https://as.vanderbilt.edu/psychology/bio/georgene-troseth/
  481017: { female: true, skin: 1, hairStyle: 10, hair: 2, glasses: 2, faceShape: 2 },
  // Gerald Roth, https://engineering.vanderbilt.edu/bio/gerald-roth/
  2021744: { female: false, skin: 2, hairStyle: 7, hair: 0, glasses: 0, faceShape: 2 },
  // Gianni Castiglione, https://as.vanderbilt.edu/biological-sciences/bio/gianni-castiglione
  3038871: { female: false, skin: 2, hairStyle: 7, hair: 0, glasses: 2, faceShape: 1, facialHair: "goatee" },
  // Gieri Simonett, https://as.vanderbilt.edu/math/bio/gieri-simonett
  352257: { female: false, skin: 1, hairStyle: 8, hair: 7, glasses: 2, faceShape: 2 },
  // Gilman Whiting, https://as.vanderbilt.edu/african-american-diaspora-studies/bio/gilman-whiting
  742312: { female: false, skin: 5, hairStyle: 0, hair: 1, glasses: 0, faceShape: 2, facialHair: "goatee" },
  // Gina Bai, https://engineering.vanderbilt.edu/bio/gina-bai/
  2831810: { female: true, skin: 2, hairStyle: 10, hair: 1, glasses: 0, faceShape: 1 },
  // Graham Hemingway, https://engineering.vanderbilt.edu/bio/graham-hemingway/
  1857506: { female: false, skin: 2, hairStyle: 6, hair: 2, glasses: 0, faceShape: 2 },
  // Hao Wu, https://peabody.vanderbilt.edu/bio/hao-wu/
  2460835: { female: false, skin: 2, hairStyle: 1, hair: 1, glasses: 2, faceShape: 2 },
  // Heather Lefkowitz, https://peabody.vanderbilt.edu/bio/heather-lefkowitz/
  2318261: { female: true, skin: 1, hairStyle: 10, hair: 7, glasses: 0, faceShape: 1 },
  // Heather Luea, https://as.vanderbilt.edu/economics/bio/heather-luea
  1368759: { female: true, skin: 1, hairStyle: 3, hair: 4, glasses: 0, faceShape: 1 },
  // Helmut Smith, https://as.vanderbilt.edu/history/bio/helmut-smith
  141517: { female: false, skin: 2, hairStyle: 2, hair: 0, glasses: 0, faceShape: 2 },
  // Heraldo Falconi, https://as.vanderbilt.edu/romance-languages/bio/heraldo-falconi/
  1093733: { female: false, skin: 3, hairStyle: 1, hair: 1, glasses: 0, faceShape: 2 },
  // Hojat Ghandi, https://as.vanderbilt.edu/economics/bio/hojat-ghandi
  2070266: { female: false, skin: 3, hairStyle: 8, hair: 7, glasses: 2, faceShape: 2 },
  // Hojjatallah Ghandi, https://as.vanderbilt.edu/economics/bio/hojat-ghandi
  2058521: { female: false, skin: 3, hairStyle: 8, hair: 7, glasses: 2, faceShape: 2 },
  // Holly Tucker, https://as.vanderbilt.edu/romance-languages/bio/holly-tucker/
  980820: { female: true, skin: 1, hairStyle: 10, hair: 5, glasses: 0, faceShape: 2 },
  // Isabel Gauthier, https://peabody.vanderbilt.edu/bio/isabel-gauthier/
  463262: { female: true, skin: 1, hairStyle: 3, hair: 2, glasses: 2, faceShape: 2 },
  // Jacob Haley, https://as.vanderbilt.edu/math/bio/jacob-haley
  2842672: { female: false, skin: 1, hairStyle: 8, hair: 2, glasses: 0, faceShape: 1 },
  // Jacob Sauer, https://as.vanderbilt.edu/anthropology/bio/jacob-sauer
  1896806: { female: false, skin: 1, hairStyle: 8, hair: 3, glasses: 0, faceShape: 1, facialHair: "beard" },
  // James Pask, https://as.vanderbilt.edu/biological-sciences/bio/james-pask
  2459531: { female: false, skin: 1, hairStyle: 8, hair: 0, glasses: 0, faceShape: 1 },
  // Jamie Leddin, https://www.vanderbilt.edu/ingram/person/jamie-leddin/
  2287105: { female: true, skin: 2, hairStyle: 3, hair: 4, glasses: 0, faceShape: 2 },
  // Jamie Pope, https://nursing.vanderbilt.edu/news/2013/04/24/lights-camera-action/
  595162: { female: true, skin: 1, hairStyle: 3, hair: 3, glasses: 0, faceShape: 1 },
  // Jared Nordman, https://as.vanderbilt.edu/biological-sciences/bio/jared-nordman
  2231438: { female: false, skin: 1, hairStyle: 6, hair: 0, glasses: 0, faceShape: 2 },
  // Jeffrey Johnston, https://as.vanderbilt.edu/chemistry/bio/jeffrey-johnston
  1110297: { female: false, skin: 1, hairStyle: 8, hair: 3, glasses: 2, faceShape: 2 },
  // Jeremy Payne, https://peabody.vanderbilt.edu/bio/jeremy-payne/
  2278305: { female: false, skin: 2, hairStyle: 9, hair: 2, glasses: 0, faceShape: 1, facialHair: "beard" },
  // Jesus Ruiz, https://as.vanderbilt.edu/history/bio/jesus-ruiz/
  2964408: { female: false, skin: 3, hairStyle: 8, hair: 1, glasses: 0, faceShape: 2, facialHair: "beard" },
  // John Ahner, https://as.vanderbilt.edu/math/bio/john-ahner/
  135194: { female: false, skin: 1, hairStyle: 7, hair: 7, glasses: 0, faceShape: 2 },
  // John Conley, https://as.vanderbilt.edu/economics/bio/john-conley
  352630: { female: false, skin: 1, hairStyle: 8, hair: 3, glasses: 0, faceShape: 1 },
  // John Geer, https://as.vanderbilt.edu/political-science/bio/john-geer
  177514: { female: false, skin: 1, hairStyle: 6, hair: 7, glasses: 0, faceShape: 2, facialHair: "beard" },
  // John Lachs, https://as.vanderbilt.edu/philosophy/bio/john-lachs/
  141560: { female: false, skin: 1, hairStyle: 6, hair: 7, glasses: 2, faceShape: 1 },
  // John Sides, https://as.vanderbilt.edu/political-science/bio/john-sides
  2538526: { female: false, skin: 1, hairStyle: 8, hair: 0, glasses: 0, faceShape: 2 },
  // John Stromme, https://as.vanderbilt.edu/economics/bio/john-stromme
  2965258: { female: false, skin: 1, hairStyle: 8, hair: 2, glasses: 0, faceShape: 2 },
  // John Vrooman, https://news.vanderbilt.edu/2020/07/17/john-vrooman-revered-professor-of-sports-economics-has-died/
  126731: { female: false, skin: 1, hairStyle: 8, hair: 3, glasses: 0, faceShape: 1 },
  // Jonathan Hiskey, https://as.vanderbilt.edu/political-science/bio/jonathan-hiskey
  787998: { female: false, skin: 1, hairStyle: 1, hair: 7, glasses: 0, faceShape: 1 },
  // Jose Aznar, https://as.vanderbilt.edu/romance-languages/bio/jose-aznar/
  1106974: { female: false, skin: 2, hairStyle: 9, hair: 0, glasses: 0, faceShape: 1 },
  // Joseph Wehby, https://peabody.vanderbilt.edu/bio/joseph-wehby/
  283303: { female: false, skin: 3, hairStyle: 8, hair: 0, glasses: 0, faceShape: 2 },
  // Julia Noland, https://peabody.vanderbilt.edu/bio/julia-noland/
  1194301: { female: true, skin: 1, hairStyle: 3, hair: 0, glasses: 0, faceShape: 1 },
  // Julian Hillyer, https://as.vanderbilt.edu/biological-sciences/bio/julian-hillyer
  1421625: { female: false, skin: 2, hairStyle: 8, hair: 7, glasses: 0, faceShape: 2 },
  // Julie Johnson, https://engineering.vanderbilt.edu/bio/julie-johnson/
  555719: { female: true, skin: 1, hairStyle: 10, hair: 5, glasses: 0, faceShape: 2 },
  // Justin Quarry, https://as.vanderbilt.edu/english/bio/justin-quarry
  1526447: { female: false, skin: 1, hairStyle: 1, hair: 7, glasses: 0, faceShape: 2 },
  // Karim Nchare, https://as.vanderbilt.edu/economics/bio/karim-nchare
  2829180: { female: false, skin: 7, hairStyle: 0, hair: 1, glasses: 0, faceShape: 1 },
  // Katherine Carroll, https://as.vanderbilt.edu/political-science/bio/katherine-carroll
  806043: { female: true, skin: 1, hairStyle: 10, hair: 3, glasses: 0, faceShape: 1 },
  // Katherine Friedman, https://as.vanderbilt.edu/biological-sciences/bio/katherine-friedman
  439749: { female: true, skin: 1, hairStyle: 10, hair: 6, glasses: 2, faceShape: 1 },
  // Keivan Stassun, https://as.vanderbilt.edu/physics-astronomy/bio/keivan-stassun/
  485264: { female: false, skin: 3, hairStyle: 2, hair: 0, glasses: 0, faceShape: 2 },
  // Ken Catania, https://as.vanderbilt.edu/biological-sciences/bio/kenneth-catania
  240655: { female: false, skin: 1, hairStyle: 1, hair: 7, glasses: 0, faceShape: 2, facialHair: "beard" },
  // Kendal Broadie, https://as.vanderbilt.edu/biological-sciences/bio/kendal-broadie
  359640: { female: false, skin: 1, hairStyle: 6, hair: 7, glasses: 0, faceShape: 2, facialHair: "beard" },
  // Kent Dolezal, https://as.vanderbilt.edu/economics/bio/kent-dolezal
  2212687: { female: false, skin: 2, hairStyle: 6, hair: 7, glasses: 0, faceShape: 1 },
  // Larisa DeSantis, https://as.vanderbilt.edu/biological-sciences/bio/larisa-desantis
  2007141: { female: true, skin: 1, hairStyle: 2, hair: 4, glasses: 2, faceShape: 1 },
  // Laura Novick, https://peabody.vanderbilt.edu/bio/laura-novick/
  277130: { female: true, skin: 1, hairStyle: 10, hair: 7, glasses: 0, faceShape: 2 },
  // Lauren Jackson, https://as.vanderbilt.edu/biological-sciences/bio/lauren-jackson
  1997682: { female: true, skin: 1, hairStyle: 10, hair: 3, glasses: 0, faceShape: 1 },
  // Laurence Zwiebel, https://as.vanderbilt.edu/biological-sciences/bio/laurence-zwiebel
  1122786: { female: false, skin: 1, hairStyle: 7, hair: 0, glasses: 2, faceShape: 1, facialHair: "beard" },
  // Laurie Woods, https://as.vanderbilt.edu/sociology/bio/laurie-woods
  1052727: { female: true, skin: 1, hairStyle: 10, hair: 4, glasses: 0, faceShape: 1 },
  // Leigh Gilchrist, https://peabody.vanderbilt.edu/bio/leigh-gilchrist/
  904819: { female: true, skin: 1, hairStyle: 3, hair: 5, glasses: 0, faceShape: 1 },
  // Leor Halevi, https://as.vanderbilt.edu/history/bio/leor-halevi
  1353401: { female: false, skin: 2, hairStyle: 7, hair: 0, glasses: 0, faceShape: 2 },
  // Leslie Kirby, https://kirby.socialpsychology.org/
  273719: { female: true, skin: 1, hairStyle: 3, hair: 5, glasses: 0, faceShape: 1 },
  // Lily Claiborne, https://serc.carleton.edu/person/38901.html
  1748660: { female: true, skin: 1, hairStyle: 10, hair: 4, glasses: 0, faceShape: 1 },
  // Lina Deng, https://engineering.vanderbilt.edu/bio/lina-deng/
  2956673: { female: true, skin: 2, hairStyle: 10, hair: 1, glasses: 0, faceShape: 2 },
  // Lorraine Catanzaro, https://as.vanderbilt.edu/romance-languages/bio/lorraine-catanzaro/
  1076306: { female: true, skin: 1, hairStyle: 3, hair: 3, glasses: 0, faceShape: 1 },
  // Lynn Enterline, https://as.vanderbilt.edu/english/bio/lynn-enterline
  393864: { female: true, hairStyle: 8, glasses: 0, faceShape: 2 },
  // Malcolm Getz, https://as.vanderbilt.edu/economics/bio/malcolm-getz/
  331606: { female: false, skin: 1, hairStyle: 1, hair: 7, glasses: 2, faceShape: 1 },
  // Marc Hetherington, https://as.vanderbilt.edu/political-science/bio/marc-hetherington/
  496861: { female: false, skin: 1, hairStyle: 8, hair: 3, glasses: 0, faceShape: 1 },
  // Maria Osina, https://peabody.vanderbilt.edu/bio/maria-osina/
  1940682: { female: true, skin: 0, hairStyle: 3, hair: 2, glasses: 0, faceShape: 2 },
  // Maria Pintane, https://as.vanderbilt.edu/romance-languages/bio/maria-pintane/
  1484537: { female: true, skin: 1, hairStyle: 3, hair: 7, glasses: 2, faceShape: 2 },
  // Mariano Sana, https://as.vanderbilt.edu/sociology/bio/mariano-sana
  1854306: { female: false, skin: 1, hairStyle: 9, hair: 2, glasses: 0, faceShape: 2 },
  // Mark Woelfle, https://as.vanderbilt.edu/biological-sciences/bio/mark-woelfle
  285414: { female: false, skin: 2, hairStyle: 1, hair: 7, glasses: 0, faceShape: 2, facialHair: "beard" },
  // Markus Eberl, https://as.vanderbilt.edu/anthropology/bio/markus-eberl
  1624616: { female: false, skin: 1, hairStyle: 6, hair: 2, glasses: 1, faceShape: 2 },
  // Md Kamrul Hasan, https://engineering.vanderbilt.edu/bio/kamrul-hasan/
  2667309: { female: false, skin: 4, hairStyle: 8, hair: 1, glasses: 0, faceShape: 2 },
  // Meredyth Wegener, https://as.vanderbilt.edu/neuroscience/bio/meredyth-wegener
  2548388: { female: true, skin: 1, hairStyle: 3, hair: 6, glasses: 0, faceShape: 2 },
  // Michael Bess, https://as.vanderbilt.edu/history/bio/michael-bess
  137052: { female: false, skin: 1, hairStyle: 8, hair: 2, glasses: 2, faceShape: 2 },
  // Michael Rose, https://blair.vanderbilt.edu/bio/michael-alecrose/
  140079: { female: false, skin: 2, hairStyle: 6, hair: 7, glasses: 1, faceShape: 2 },
  // Myrna Wooders, https://as.vanderbilt.edu/economics/bio/myrna-wooders
  914323: { female: true, skin: 2, hairStyle: 2, hair: 2, glasses: 0, faceShape: 1 },
  // Nathalie Porter, https://as.vanderbilt.edu/romance-languages/bio/dieu-porter/
  197693: { female: true, skin: 2, hairStyle: 3, hair: 3, glasses: 0, faceShape: 2 },
  // Norbert Ross, https://as.vanderbilt.edu/anthropology/bio/norbert-ross
  636249: { female: false, skin: 2, hair: 7, glasses: 2, faceShape: 1, hat: 2, hatColor: 0, facialHair: "beard" },
  // Pamela Pigg, https://as.vanderbilt.edu/math/bio/pamela-pigg/
  151529: { female: true, skin: 1, hairStyle: 2, hair: 2, glasses: 2, faceShape: 1 },
  // Patrick Murphy, https://as.vanderbilt.edu/romance-languages/bio/patrick-murphy/
  741988: { female: false, skin: 1, hairStyle: 1, hair: 7, glasses: 0, faceShape: 2 },
  // Peter Lorge, https://as.vanderbilt.edu/history/bio/peter-lorge
  283299: { female: false, skin: 1, hairStyle: 1, hair: 3, glasses: 0, faceShape: 2 },
  // Prasad Polavarapu, https://as.vanderbilt.edu/chemistry/bio/prasad-polavarapu
  488665: { female: false, skin: 5, hairStyle: 7, hair: 7, glasses: 2, faceShape: 2 },
  // Rares Rasdeaconu, https://as.vanderbilt.edu/math/bio/rares-rasdeaconu
  1755842: { female: false, skin: 2, hairStyle: 9, hair: 7, glasses: 0, faceShape: 2, facialHair: "beard" },
  // Richard Lloyd, https://as.vanderbilt.edu/sociology/bio/richard-lloyd
  597006: { female: false, hairStyle: 8, glasses: 2, faceShape: 2 },
  // Robert Driskill, https://as.vanderbilt.edu/economics/bio/robert-driskill/
  451461: { female: false, skin: 2, hairStyle: 6, hair: 7, glasses: 0, faceShape: 1, facialHair: "goatee" },
  // Robert Fry, https://blair.vanderbilt.edu/bio/robert-webb-fry/
  589349: { female: false, skin: 1, hairStyle: 6, hair: 2, glasses: 2, faceShape: 1 },
  // Robert Tairas, https://engineering.vanderbilt.edu/bio/robert-tairas/
  1889397: { female: false, skin: 2, hairStyle: 8, hair: 1, glasses: 2, faceShape: 2 },
  // Robert Talisse, https://as.vanderbilt.edu/philosophy/bio/robertb-talisse
  333312: { female: false, skin: 2, hairStyle: 8, hair: 2, glasses: 2, faceShape: 1 },
  // Ryan Balch, https://peabody.vanderbilt.edu/bio/ryan-balch/
  2042453: { female: false, skin: 1, hairStyle: 7, hair: 0, glasses: 0, faceShape: 2 },
  // Sandra Rosenthal, https://engineering.vanderbilt.edu/bio/sandra-rosenthal/
  353401: { female: true, skin: 1, hairStyle: 1, hair: 5, glasses: 0, faceShape: 1 },
  // Sarah Delassus, https://as.vanderbilt.edu/romance-languages/bio/sarah-delassus/
  140948: { female: true, skin: 1, hairStyle: 3, hair: 0, glasses: 0, faceShape: 1 },
  // Scott Aikin, https://as.vanderbilt.edu/classical-religious/bio/scott-aikin/
  772978: { female: false, skin: 2, hairStyle: 6, hair: 0, glasses: 2, faceShape: 2, facialHair: "beard" },
  // Sean McAfee, https://as.vanderbilt.edu/math/bio/sean-mcafee
  2838696: { female: false, skin: 1, hairStyle: 6, hair: 7, glasses: 2, faceShape: 2, facialHair: "beard" },
  // Seth Bordenstein, https://www.vanderbilt.edu/evolution/person/seth-bordenstein/
  1485623: { female: false, skin: 1, hairStyle: 1, hair: 3, glasses: 0, faceShape: 1, facialHair: "beard" },
  // Shane Hutton, https://peabody.vanderbilt.edu/bio/shane-hutton/
  2136045: { female: false, skin: 1, hairStyle: 8, hair: 2, glasses: 2, faceShape: 2 },
  // Sheri Shaneyfelt, https://as.vanderbilt.edu/history-art-architecture/bio/sheri-shaneyfelt
  140114: { female: true, skin: 2, hairStyle: 3, hair: 1, glasses: 0, faceShape: 1 },
  // Shervin Hajiamini, https://engineering.vanderbilt.edu/bio/shervin-hajiamini/
  2729239: { female: false, skin: 2, hairStyle: 7, hair: 1, glasses: 0, faceShape: 2 },
  // Stephen Buckles, https://as.vanderbilt.edu/economics/bio/stephen-buckles/
  126728: { female: false, skin: 1, hairStyle: 8, hair: 7, glasses: 0, faceShape: 1 },
  // Steven Csorna, https://as.vanderbilt.edu/physics-astronomy/bio/steven-csorna/
  767704: { female: false, skin: 1, hairStyle: 8, hair: 7, glasses: 0, faceShape: 1 },
  // Steven Hollon, https://peabody.vanderbilt.edu/bio/steven-hollon/
  518739: { female: false, skin: 1, hairStyle: 8, hair: 7, glasses: 0, faceShape: 2 },
  // Steven Townsend, https://as.vanderbilt.edu/chemistry/bio/steven-townsend
  2108589: { female: false, skin: 6, hairStyle: 6, hair: 1, glasses: 0, faceShape: 2, facialHair: "beard" },
  // Susan Kevra, https://as.vanderbilt.edu/romance-languages/bio/kevra-susan/
  272814: { female: true, skin: 1, hairStyle: 2, hair: 7, glasses: 0, faceShape: 2 },
  // Susan Verberne-Sutton, https://as.vanderbilt.edu/chemistry/bio/susan-verberne-sutton
  1974189: { female: true, skin: 1, hairStyle: 3, hair: 0, glasses: 0, faceShape: 2 },
  // Tara Todd, https://as.vanderbilt.edu/chemistry/bio/tara-todd
  512403: { female: true, skin: 1, hairStyle: 3, hair: 2, glasses: 0, faceShape: 1 },
  // Taylor Rhoads, https://as.vanderbilt.edu/math/bio/taylor-rhoads
  2845929: { female: true, skin: 1, hairStyle: 3, hair: 4, glasses: 0, faceShape: 1 },
  // Thomas Clements, https://as.vanderbilt.edu/biological-sciences/bio/thomas-clements
  2402845: { female: false, skin: 1, hairStyle: 1, hair: 2, glasses: 0, faceShape: 2, facialHair: "beard" },
  // Thomas Schwartz, https://as.vanderbilt.edu/history/bio/thomas-schwartz
  285419: { female: false, skin: 1, hairStyle: 8, hair: 7, glasses: 0, faceShape: 2 },
  // Tiffiny Tung, https://as.vanderbilt.edu/anthropology/bio/tung-tiffiny
  526362: { female: true, skin: 1, hairStyle: 3, hair: 0, glasses: 0, faceShape: 2 },
  // Tim Holman, https://engineering.vanderbilt.edu/bio/tim-holman/
  907510: { female: false, skin: 1, hairStyle: 8, hair: 0, glasses: 2, faceShape: 1 },
  // Timothy Hanusa, https://as.vanderbilt.edu/chemistry/bio/timothy-hanusa
  154893: { female: false, skin: 0, hairStyle: 6, hair: 7, glasses: 2, faceShape: 2, facialHair: "beard" },
  // Todd Graham, https://as.vanderbilt.edu/biological-sciences/bio/todd-graham
  467248: { female: false, skin: 1, hairStyle: 1, hair: 7, glasses: 2, faceShape: 1 },
  // Victoria Gardner, https://as.vanderbilt.edu/romance-languages/bio/victoria-gardner/
  914339: { female: true, skin: 2, hairStyle: 10, hair: 0, glasses: 0, faceShape: 1 },
  // Vikash Singh, https://engineering.vanderbilt.edu/bio/vikash-singh/
  2290434: { female: false, skin: 5, hairStyle: 1, hair: 1, glasses: 0, faceShape: 1 },
  // William Caferro, https://as.vanderbilt.edu/history/bio/william-caferro/
  141521: { female: false, skin: 3, hairStyle: 2, hair: 0, glasses: 1, faceShape: 2 },
  // William Hale, https://as.vanderbilt.edu/sociology/bio/william-hale/
  2237709: { female: false, skin: 1, hairStyle: 8, hair: 2, glasses: 2, faceShape: 2, facialHair: "beard" },
  // Xiaohua Jiang, https://as.vanderbilt.edu/chemistry/bio/xiaohua-jiang
  2999097: { female: true, skin: 2, hairStyle: 10, hair: 1, glasses: 0, faceShape: 1 },
  // Yiorgos Kostoulas, https://engineering.vanderbilt.edu/bio/yiorgos-kostoulas/
  2481213: { female: false, skin: 3, hairStyle: 1, hair: 0, glasses: 0, faceShape: 2 },
  // Yoshikuni Igarashi, https://as.vanderbilt.edu/history/bio/yoshikuni-igarashi
  528152: { female: false, skin: 2, hairStyle: 8, hair: 7, glasses: 0, faceShape: 2 },
  // Zaruhi Sahakyan, https://as.vanderbilt.edu/economics/bio/zaruhi-sahakyan
  2460716: { female: true, skin: 2, hairStyle: 3, hair: 0, glasses: 0, faceShape: 2 },
  // Zdravka Tzankova, https://as.vanderbilt.edu/sociology/bio/zdravka-tzankova
  2073918: { female: true, skin: 2, hairStyle: 3, hair: 0, glasses: 0, faceShape: 2 },
};
