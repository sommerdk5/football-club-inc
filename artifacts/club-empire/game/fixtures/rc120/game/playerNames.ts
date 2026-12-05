// FROZEN ORACLE - NEVER EDIT THIS FILE.
// Verbatim copy of artifacts/club-empire/game/playerNames.ts from RC 1.2.0 (commit 390eac2, Build A), vendored by tests/rc120/vendor-rc120.mjs.
// Everything below the end marker is byte-identical to the original; game/rc120-oracle.check.ts fails on any edit.
// @rc120-oracle-end-header
/** Curated fictional combinations; no real player database or personal records. */
export type NamePool = {
  country: string;
  label: string;
  culture: string;
  given: readonly string[];
  family: readonly string[];
  familyFirst?: boolean;
  twoFamilies?: boolean;
};
const words = (value: string) => value.split('|');

export const NAME_POOLS: readonly NamePool[] = [
  {
    country: 'DK', label: 'Denmark', culture: 'Danish',
    given: words('Mikkel|Magnus|Frederik|Christian|Emil|Viktor|William|Oscar|Oliver|Noah|Lucas|Elias|Valdemar|Malthe|Lauge|Villads|Aksel|August|Johan|Anton|Alfred|Carl|Søren|Anders|Jesper|Kasper|Rasmus|Nikolaj|Mathias|Tobias'),
    family: words('Jensen|Nielsen|Hansen|Pedersen|Andersen|Christensen|Larsen|Sørensen|Rasmussen|Jørgensen|Petersen|Madsen|Kristensen|Olsen|Thomsen|Christiansen|Poulsen|Johansen|Møller|Mortensen|Knudsen|Jakobsen|Jacobsen|Lund|Holm|Berg|Vestergaard|Nørgaard|Henriksen|Lauridsen'),
  },
  {
    country: 'GB', label: 'United Kingdom', culture: 'English',
    given: words('Oliver|George|Arthur|Harry|Jack|Henry|Charlie|Thomas|Alfie|Freddie|Theo|William|Edward|James|Joshua|Samuel|Daniel|Benjamin|Alexander|Joseph|Jacob|Archie|Harrison|Stanley|Toby|Reuben|Nathan|Elliot|Finley|Lewis'),
    family: words('Smith|Jones|Taylor|Brown|Williams|Wilson|Johnson|Davies|Robinson|Wright|Thompson|Evans|Walker|White|Roberts|Green|Hall|Wood|Jackson|Clarke|Harris|Edwards|Turner|Martin|Cooper|Hill|Ward|Morris|Moore|Clark'),
  },
  {
    country: 'DE', label: 'Germany', culture: 'German',
    given: words('Lukas|Leon|Finn|Paul|Jonas|Elias|Noah|Felix|Ben|Maximilian|Julian|Emil|Anton|Oskar|Moritz|Johannes|Jakob|Niklas|Florian|Matthias|Tobias|Philipp|Simon|David|Sebastian|Fabian|Henrik|Lennard|Jannik|Vincent'),
    family: words('Müller|Schmidt|Schneider|Fischer|Weber|Meyer|Wagner|Becker|Schulz|Hoffmann|Schäfer|Koch|Bauer|Richter|Klein|Wolf|Schröder|Neumann|Schwarz|Zimmermann|Braun|Krüger|Hofmann|Hartmann|Lange|Schmitt|Werner|Schmitz|Krause|Meier'),
  },
  {
    country: 'FR', label: 'France', culture: 'French',
    given: words('Gabriel|Raphaël|Léo|Louis|Arthur|Jules|Hugo|Maël|Noah|Adam|Lucas|Liam|Sacha|Gabin|Nathan|Aaron|Mohamed|Paul|Éden|Tom|Noé|Mathis|Ethan|Isaac|Victor|Antoine|Clément|Baptiste|Étienne|Théo'),
    family: words('Martin|Bernard|Thomas|Petit|Robert|Richard|Durand|Dubois|Moreau|Laurent|Simon|Michel|Lefebvre|Leroy|Roux|David|Bertrand|Morel|Fournier|Girard|Bonnet|Dupont|Lambert|Fontaine|Rousseau|Vincent|Muller|Lefèvre|Faure|André'),
  },
  {
    country: 'ES', label: 'Spain', culture: 'Spanish', twoFamilies: true,
    given: words('Alejandro|Álvaro|Andrés|Ángel|Antonio|Carlos|César|Cristian|Daniel|David|Diego|Eduardo|Emilio|Enrique|Esteban|Felipe|Fernando|Francisco|Gabriel|Gonzalo|Guillermo|Héctor|Hugo|Ignacio|Ismael|Iván|Jaime|Javier|Jesús|Joaquín|Jorge|José|Juan|Julio|Leo|Lucas|Luis|Manuel|Marcos|Mario|Martín|Mateo|Matías|Miguel|Nicolás|Óscar|Pablo|Pedro|Rafael|Ramón|Raúl|Ricardo|Roberto|Rodrigo|Rubén|Salvador|Samuel|Santiago|Sergio|Tomás|Valentín|Vicente|Víctor|Adrián'),
    family: words('García|Fernández|González|Rodríguez|López|Martínez|Sánchez|Pérez|Gómez|Martín|Jiménez|Ruiz|Hernández|Díaz|Moreno|Muñoz|Álvarez|Romero|Alonso|Gutiérrez|Navarro|Torres|Domínguez|Vázquez|Ramos|Gil|Ramírez|Serrano|Blanco|Molina|Morales|Suárez|Ortega|Delgado|Castro|Ortiz|Rubio|Marín|Sanz|Núñez|Iglesias|Medina|Garrido|Cortés|Castillo|Santos|Lozano|Guerrero|Cano|Prieto|Méndez|Cruz|Calvo|Gallego|Vidal|León|Herrera|Márquez|Peña|Flores|Cabrera|Campos|Vega|Fuentes'),
  },
  {
    country: 'PT', label: 'Portugal', culture: 'Portuguese',
    given: words('João|Francisco|Afonso|Duarte|Tomás|Lourenço|Santiago|Gabriel|Martim|Rodrigo|Guilherme|Miguel|Pedro|Rafael|Tiago|Diogo|António|José|Manuel|David|Leonardo|Simão|Salvador|Vicente|Vasco|Gonçalo|Henrique|Luís|Rui|Nuno'),
    family: words('Silva|Santos|Ferreira|Pereira|Oliveira|Costa|Rodrigues|Martins|Jesus|Sousa|Fernandes|Gonçalves|Gomes|Lopes|Marques|Alves|Almeida|Ribeiro|Pinto|Carvalho|Teixeira|Moreira|Correia|Mendes|Nunes|Soares|Vieira|Monteiro|Cardoso|Rocha'),
  },
  {
    country: 'BR', label: 'Brazil', culture: 'Brazilian Portuguese',
    given: words('Arthur|Bernardo|Heitor|Davi|Gabriel|Samuel|Pedro|Lucas|Matheus|Rafael|Gustavo|Felipe|Thiago|Vinícius|Bruno|Caio|Enzo|Lorenzo|Murilo|Breno|Danilo|Eduardo|Henrique|Igor|Leandro|Marcelo|Otávio|Renato|Vítor|Wesley'),
    family: words('da Silva|dos Santos|de Oliveira|de Souza|Rodrigues|Ferreira|Alves|Pereira|Lima|Gomes|Costa|Ribeiro|Martins|Carvalho|Almeida|Lopes|Soares|Fernandes|Vieira|Barbosa|Rocha|Dias|Nascimento|Andrade|Moreira|Nunes|Marques|Machado|Freitas|Cardoso'),
  },
  {
    country: 'JP', label: 'Japan', culture: 'Japanese, romanized', familyFirst: true,
    given: words('Haruto|Yuto|Sota|Yuki|Hayato|Ren|Minato|Haru|Riku|Kaito|Asahi|Itsuki|Sora|Hinata|Tsubasa|Takumi|Daiki|Ryota|Shota|Kenta|Naoki|Takuya|Hiroki|Yusuke|Kosuke|Shun|Keita|Taichi|Masato|Akira'),
    family: words('Sato|Suzuki|Takahashi|Tanaka|Watanabe|Ito|Yamamoto|Nakamura|Kobayashi|Kato|Yoshida|Yamada|Sasaki|Yamaguchi|Matsumoto|Inoue|Kimura|Hayashi|Shimizu|Yamazaki|Mori|Abe|Ikeda|Hashimoto|Ishikawa|Yamashita|Ogawa|Ishii|Hasegawa|Goto'),
  },
  {
    country: 'KR', label: 'South Korea', culture: 'Korean, romanized', familyFirst: true,
    given: words('Min-jun|Seo-jun|Do-yun|Ye-jun|Si-woo|Ha-jun|Ju-won|Ji-ho|Ji-hu|Jun-seo|Jun-woo|Do-hyun|Hyun-woo|Ji-hun|Woo-jin|Sun-woo|Jun-hyuk|Hyun-jun|Min-seok|Seung-hyun|Sung-min|Jae-hyun|Dong-hyun|Tae-hyun|Young-jun|Ji-sung|Seung-woo|Jae-min|Min-ho|Tae-min'),
    family: words('Kim|Lee|Park|Choi|Jung|Kang|Cho|Yoon|Jang|Lim|Han|Oh|Seo|Shin|Kwon|Hwang|Ahn|Song|Ryu|Hong|Jeon|Moon|Yang|Son|Baek|Heo|Nam|Shim|Noh|Ha'),
  },
  {
    country: 'CN', label: 'China', culture: 'Mandarin Chinese, pinyin', familyFirst: true,
    given: words('Wei|Jun|Lei|Tao|Hao|Jie|Peng|Bin|Feng|Ming|Qiang|Bo|Chao|Cheng|Dong|Gang|Guang|Hai|Hong|Jian|Kai|Liang|Long|Ning|Ping|Qiangsheng|Rui|Sheng|Tian|Yong'),
    family: words('Wang|Li|Zhang|Liu|Chen|Yang|Zhao|Huang|Zhou|Wu|Xu|Sun|Hu|Zhu|Gao|Lin|He|Guo|Ma|Luo|Liang|Song|Zheng|Xie|Han|Tang|Feng|Yu|Dong|Xiao'),
  },
  {
    country: 'NG', label: 'Nigeria', culture: 'Yoruba',
    given: words('Adeola|Adekunle|Ademola|Adebayo|Adedeji|Adegoke|Adeyemi|Akin|Akinola|Akinwale|Ayodeji|Ayotunde|Babatunde|Femi|Folarin|Gbenga|Kayode|Kehinde|Kunle|Lekan|Olamide|Olumide|Oluwaseun|Oluwafemi|Oluwatobi|Oluwatoyin|Segun|Taiwo|Tunde|Wale'),
    family: words('Adebisi|Adebayo|Adedoyin|Adegbite|Adekunle|Adeleke|Ademola|Adeniran|Adeniyi|Adesanya|Adesina|Adeyemi|Ajayi|Akinbiyi|Akinola|Akinsola|Akinwale|Alabi|Aremu|Awolowo|Babajide|Balogun|Bamgbose|Daramola|Fagbenle|Falade|Lawal|Ogundele|Ogunleye|Olatunji'),
  },
];

export const COUNTRY_LABELS: Readonly<Record<string, string>> = Object.freeze({
  ZZ: 'Unspecified nationality',
  ...Object.fromEntries(NAME_POOLS.map(pool => [pool.country, pool.label])),
});
export const validNationality = (value: unknown): value is string =>
  typeof value === 'string' && Object.hasOwn(COUNTRY_LABELS, value);
