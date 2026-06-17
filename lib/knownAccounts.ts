/**
 * Curated lists of well-known Instagram handles.
 *
 * We cannot call the Instagram API without auth, so a username like
 * "cristiano" or "zendaya" is indistinguishable from a regular person by text
 * alone. To catch the common cases anyway, we match handles against this
 * hand-maintained list of famous accounts. It is intentionally not exhaustive:
 * it covers many of the most-followed accounts and big brands, and the user
 * corrects anything it misses with the per-row toggle.
 *
 * All entries are lowercase, with no leading "@".
 */

/** Individual public figures: musicians, actors, athletes, influencers. */
const CELEBRITIES = [
  "cristiano", "leomessi", "kyliejenner", "selenagomez", "therock",
  "arianagrande", "kimkardashian", "beyonce", "khloekardashian", "justinbieber",
  "kendalljenner", "kourtneykardash", "neymarjr", "taylorswift", "jlo",
  "virat.kohli", "nickiminaj", "mileycyrus", "katyperry", "kevinhart4real",
  "ddlovato", "theweeknd", "zendaya", "champagnepapi", "badgalriri", "shakira",
  "davidbeckham", "kingjames", "snoopdogg", "gigihadid", "iamcardib",
  "chrisbrownofficial", "kanyewest", "champagnepapi", "vindiesel", "shawnmendes",
  "billieeilish", "dualipa", "camila_cabello", "ladygaga", "kevinhart",
  "willsmith", "tomholland2013", "robertdowneyjr", "chrishemsworth",
  "zacefron", "leonardodicaprio", "natgeoyourshot", "emmawatson", "gal_gadot",
  "scarlettjohanssonofficial", "priyankachopra", "deepikapadukone",
  "iamzlatanibrahimovic", "garethbale11", "k.mbappe", "erling.haaland",
  "lewishamilton", "f1", "elonrmuskk", "barackobama", "jamesrodriguez10",
  "iamwill", "ronaldinho", "alicia keys", "aliciakeys", "rogerfederer",
  "serenawilliams", "usainbolt", "stephencurry30", "kingjames", "naomi",
  "vancityreynolds", "kevinhart", "thenotoriousmma", "conormcgregor",
  "ronaldo", "messi", "drake", "rihanna", "beyonceknowles", "mrbeast",
  "khaby00", "khaby.lame", "addisonraee", "charlidamelio", "jamescharles",
  "jeffreestar", "loganpaul", "jakepaul", "pewdiepie", "kingbach", "lelepons",
];

/** Product brands, companies, media outlets, fashion houses. */
const BRANDS = [
  "instagram", "nike", "adidas", "zara", "hm", "chanel", "gucci",
  "louisvuitton", "dior", "prada", "versace", "burberry", "balenciaga",
  "fendi", "armani", "ralphlauren", "calvinklein", "tommyhilfiger",
  "starbucks", "mcdonalds", "cocacola", "pepsi", "redbull", "spotify",
  "netflix", "amazon", "google", "apple", "microsoft", "samsung", "samsungmobile",
  "playstation", "xbox", "nintendo", "marvel", "dc", "disney", "pixar",
  "victoriassecret", "fentybeauty", "hudabeauty", "kyliecosmetics",
  "sephora", "maccosmetics", "maybelline", "loreal", "nyxcosmetics",
  "thefashionbomb", "vogue", "voguemagazine", "gq", "elleusa", "harpersbazaarus",
  "espn", "cnn", "bbc", "bbcnews", "nytimes", "thesun", "dailymail",
  "9gag", "buzzfeed", "vice", "ted", "natgeo", "natgeotravel",
  "redbull", "gopro", "canon", "nikon", "sony", "lego", "ikea", "tesla",
  "teslamotors", "spacex", "uber", "airbnb", "tiktok", "youtube", "facebook",
  "whatsapp", "snapchat", "twitter", "x", "pinterest", "reddit", "twitch",
  "h_m", "uniqlo", "shein", "asos", "forever21",
];

/** Organisations: sports clubs/leagues, nonprofits, agencies, institutions. */
const ORGS = [
  "fcbarcelona", "realmadrid", "manchesterunited", "manchestercity",
  "liverpoolfc", "chelseafc", "arsenal", "juventus", "psg", "acmilan",
  "inter", "atleticodemadrid", "borussiadortmund", "fcbayern",
  "premierleague", "championsleague", "laliga", "seriea", "bundesliga_en",
  "ligue1", "uefa", "fifaworldcup", "fifa", "nba", "nfl", "mlb", "nhl",
  "wwe", "ufc", "f1", "motogp", "olympics", "teamusa", "nasa", "esa",
  "who", "unicef", "un", "redcross", "wwf", "greenpeace", "amnesty",
  "doctorswithoutborders", "savethechildren", "worldwildlife",
  "harvard", "mit", "stanford", "oxford_uni", "cambridgeuniversity",
];

const CELEBRITY_SET = new Set(CELEBRITIES);
const BRAND_SET = new Set(BRANDS);
const ORG_SET = new Set(ORGS);

/**
 * Look up a known account by exact (lowercased) handle. Returns the matched
 * category, or null if the handle is not in any curated list.
 */
export function knownCategory(username: string): "brand" | "org" | null {
  const u = username.toLowerCase().trim();
  // Celebrities are surfaced under the "Brand/celeb" category.
  if (CELEBRITY_SET.has(u) || BRAND_SET.has(u)) return "brand";
  if (ORG_SET.has(u)) return "org";
  return null;
}
