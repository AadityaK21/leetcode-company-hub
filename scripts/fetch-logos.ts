/**
 * Saves a small icon for each company into public/logos, so the site never
 * depends on somebody else's logo service (the last one shut down).
 *
 * Usage: npx tsx scripts/fetch-logos.ts
 *
 * Only companies listed here get a logo. Anything else shows its initials,
 * which is better than showing another company's mark.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

/** Companies whose website is simply <slug without dashes>.com. */
const DOT_COM = `
google amazon meta microsoft bloomberg uber tiktok apple oracle infosys tcs salesforce linkedin ibm visa adobe
nvidia snowflake accenture flipkart paypal snapchat phonepe cisco jpmorgan ebay doordash expedia nutanix citadel
atlassian roblox airbnb servicenow bytedance intuit cognizant qualcomm samsung wix sprinklr deloitte tesla
pinterest capgemini meesho agoda zomato rubrik sap palantir autodesk waymo yahoo swiggy rippling yelp docusign
netflix mathworks grammarly paytm databricks lyft dropbox mongodb okta siemens quora wipro openai grab amd
robinhood roku wayfair zscaler spotify verkada dell uipath inmobi makemytrip stripe mastercard myntra bcg bitgo
arcesium sofi cloudflare razorpay intel blackrock baidu coinbase criteo geico huawei freshworks crowdstrike
netapp teradata coursera hubspot ukg instacart virtu directi dream11 rakuten nokia disney twilio splunk 6sense
box opentext cohesity fidelity indeed netskope pwc affirm clevertap nike udemy altimetrik audible couchbase
factset hsbc mercari moveworks point72 ripple zoox zsassociates urbancompany att airtel nagarro twitch virtusa
optiver toast verizon duolingo alibaba amdocs chewy comcast compass github hulu qualtrics remitly riotgames
rivian wise wish asana gojek squarespace tripadvisor liveramp faire sony upstart gusto thoughtspot vmware nykaa
anthropic blinkit chubb citrix godaddy innovaccer reddit airbus nielsen shopee odoo ubs shopify patreon tomtom
appfolio aon attentive boeing broadcom cadence chime commvault deliveroo dialpad fourkites gartner honeywell
nextdoor postmates ramp samsara ericsson usaa bankofamerica airwallex activision scaler ey guidewire
techmahindra thoughtworks navan mckinsey philips tencent tinder canva cred cloudera delhivery fivetran flexera
glovoapp hotstar houzz hp informatica jio kakao livspace mixpanel newsbreak redfin zalando zendesk zillow zulily
zynga marqeta bosch adp cars24 gopuff nordstrom soundhound olx groupon target vimeo tesco unity sharechat
thousandeyes oppo valvesoftware envoy viasat mcdonalds netsuite tanium f5 starbucks nebius amadeus amplitude
andela anyscale bill browserstack braze ciena discord drawbridge etsy fastenal figma fiverr fortinet garmin
glassdoor highspot honey intercom ixigo mobileye moengage mphasis mcafee msci plaid postman qualys rackspace
redbus scale wealthfront whatfix winzogames equinix ge glean ziprecruiter xing yugabyte zappos zocdoc
interactivebrokers toyota juniper lenskart globallogic moneylion notion snapdeal deepmind naver epicgames spacex
tokopedia caterpillar pega nasdaq synopsys okx mapbox traveloka ubisoft schneider-electric coupa grubhub
smartsheet blackstone tableau sixt maersk statefarm thumbtack strava trendmicro smartnews veeva ea circle bp
gainsight nerdwallet veritas
`.trim().split(/\s+/);

/** Everyone else: our slug → their website. */
const OTHER: Record<string, string> = {
  "walmart-labs": "walmart.com", yandex: "yandex.com", "de-shaw": "deshaw.com", "goldman-sachs": "goldmansachs.com",
  zoho: "zoho.com", "capital-one": "capitalone.com", anduril: "anduril.com", "epam-systems": "epam.com",
  "morgan-stanley": "morganstanley.com", twitter: "x.com", "palo-alto-networks": "paloaltonetworks.com",
  coupang: "coupang.com", medianet: "media.net", "arista-networks": "arista.com", tekion: "tekion.com",
  "american-express": "americanexpress.com", "squarepoint-capital": "squarepoint-capital.com", zeta: "zeta.tech",
  turing: "turing.com", ola: "olacabs.com", bookingcom: "booking.com", juspay: "juspay.in", barclays: "barclays.com",
  "akuna-capital": "akunacapital.com", "bny-mellon": "bny.com", "wells-fargo": "wellsfargo.com", hcl: "hcltech.com",
  "epic-systems": "epic.com", hrt: "hudsonrivertrading.com", ixl: "ixl.com", "deutsche-bank": "db.com",
  "two-sigma": "twosigma.com", accolite: "accolite.com", akamai: "akamai.com", "fractal-analytics": "fractal.ai",
  "pocket-gems": "pocketgems.com", tinkoff: "tbank.ru", "general-motors": "gm.com", "jane-street": "janestreet.com",
  "dp-world": "dpworld.com", ozon: "ozon.ru", nuro: "nuro.ai", "c3-ai": "c3.ai", datadog: "datadoghq.com",
  millennium: "mlp.com", vk: "vk.com", whatnot: "whatnot.com", square: "squareup.com",
  "applied-intuition": "appliedintuition.com", motive: "gomotive.com", paypay: "paypay.ne.jp", revolut: "revolut.com",
  sig: "sig.com", aurora: "aurora.tech", confluent: "confluent.io", "publicis-sapient": "publicissapient.com",
  weride: "weride.ai", avito: "avito.ru", axon: "axon.com", citi: "citi.com", karat: "karat.com",
  "pure-storage": "purestorage.com", oyo: "oyorooms.com", lti: "ltimindtree.com", dunzo: "dunzo.com",
  flexport: "flexport.com", imc: "imc.com", kla: "kla.com", spinny: "spinny.com", graviton: "gravitontrading.com",
  navi: "navi.com", "info-edge": "infoedge.in", "lg-electronics": "lg.com", cashfree: "cashfree.com",
  harness: "harness.io", trilogy: "trilogy.com", optum: "optum.com", "persistent-systems": "persistent.com",
  verily: "verily.com", bolt: "bolt.eu", careem: "careem.com", rokt: "rokt.com", htc: "htc.com", hive: "thehive.ai",
  lucid: "lucidmotors.com", micro1: "micro1.ai", microstrategy: "strategy.com", quince: "quince.com",
  "riot-games": "riotgames.com", warnermedia: "wbd.com", athenahealth: "athenahealth.com",
  "the-trade-desk": "thetradedesk.com", trexquant: "trexquant.com", "josh-technology": "joshtechnologygroup.com",
  "zs-associates": "zs.com", "urban-company": "urbancompany.com", devrev: "devrev.ai", earnin: "earnin.com",
  darwinbox: "darwinbox.com", "kla-tencor": "kla.com", liftoff: "liftoff.io", mindtickle: "mindtickle.com",
  poshmark: "poshmark.com", ponyai: "pony.ai", zepto: "zeptonow.com", zoom: "zoom.us", coindcx: "coindcx.com",
  "texas-instruments": "ti.com", "tower-research": "tower-research.com", "maq-software": "maqsoftware.com",
  "aqr-capital-management": "aqr.com", carwale: "carwale.com", clari: "clari.com", drw: "drw.com",
  "ge-digital": "ge.com", "ge-healthcare": "gehealthcare.com", hpe: "hpe.com", mindtree: "ltimindtree.com",
  porter: "porter.in", "ramp-2": "ramp.com", "tiger-analytics": "tigeranalytics.com",
  "bank-of-america": "bankofamerica.com", natwest: "natwest.com", "tech-mahindra": "techmahindra.com",
  "oscar-health": "hioscar.com", sonatus: "sonatus.com", lowe: "lowes.com", "larsen-toubro": "larsentoubro.com",
  ncr: "ncr.com", "bending-spoons": "bendingspoons.com", blend: "blend.com", "blue-origin": "blueorigin.com",
  "bridgewater-associates": "bridgewater.com", canonical: "canonical.com", "cme-group": "cmegroup.com",
  "cockroach-labs": "cockroachlabs.com", dataminr: "dataminr.com", fpt: "fpt.com", fanatics: "fanatics.com",
  gameskraft: "gameskraft.com", garena: "garena.sg", glovo: "glovoapp.com",
  "jump-trading": "jumptrading.com", "kotak-mahindra-bank": "kotak.com", netease: "neteasegames.com", rbc: "rbc.com",
  worldquant: "worldquant.com", exl: "exlservice.com", stackadapt: "stackadapt.com",
  "shift-technology": "shift-technology.com", shopback: "shopback.com", singlestore: "singlestore.com",
  "societe-generale": "societegenerale.com", otterai: "otter.ai", niantic: "nianticlabs.com", toptal: "toptal.com",
  "thomson-reuters": "thomsonreuters.com", turvo: "turvo.com", "national-payments-coorperation-india": "npci.org.in",
  npci: "npci.org.in", sumologic: "sumologic.com", observeai: "observe.ai", valve: "valvesoftware.com",
  blackbuck: "blackbuck.com", "f5-networks": "f5.com", freecharge: "freecharge.in", apolloio: "apollo.io",
  acko: "acko.com", "bill-com": "bill.com", "bnp-paribas": "bnpparibas.com", avalara: "avalara.com",
  bloomreach: "bloomreach.com", brillio: "brillio.com", "bt-group": "bt.com", chalo: "chalo.com",
  checkpoint: "checkpoint.com", "coinswitch-kuber": "coinswitch.co", coveo: "coveo.com", chargebee: "chargebee.com",
  cleartrip: "cleartrip.com", "dassault-sysetmes": "3ds.com", dji: "dji.com", dtcc: "dtcc.com",
  dailyhunt: "dailyhunt.in", druva: "druva.com", fico: "fico.com", "flatiron-health": "flatiron.com",
  "gilt-groupe": "gilt.com", hbo: "hbo.com", "iit-bombay": "iitb.ac.in", hopper: "hopper.com",
  instabase: "instabase.com", jd: "jd.com", "liberty-mutual": "libertymutual.com", luxoft: "luxoft.com",
  meituan: "meituan.com", payu: "payu.in", practo: "practo.com", quantcast: "quantcast.com",
  "scale-ai": "scale.com", wayve: "wayve.ai", "western-digital": "westerndigital.com", ust: "ust.com",
  winzo: "winzogames.com", "1kosmos": "1kosmos.com", "american-airlines": "aa.com", "general-electric": "ge.com",
  "interactive-brokers": "interactivebrokers.com", "juniper-networks": "juniper.net", curefit: "cult.fit",
  "woven-by-toyota": "woven.toyota", affinity: "affinity.co", schlumberger: "slb.com", sentry: "sentry.io",
  epifi: "fi.money", fynd: "fynd.com", "axis-bank": "axisbank.com", "epic-games": "epicgames.com",
  "sambanova": "sambanova.ai", "state-farm": "statefarm.com", tiaa: "tiaa.org", slice: "sliceit.com",
  "trend-micro": "trendmicro.com", "electronic-arts": "ea.com", noon: "noon.com", line: "line.me",
  "netcracker-technology": "netcracker.com", murex: "murex.com", kickdrum: "kickdrum.com", groww: "groww.in",
  peloton: "onepeloton.com",
};

const OUT = path.join(process.cwd(), "public", "logos");
const SIZE = 96;

const BROWSER = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36" };

/** Places to look, best first. The first image that is large enough wins. */
const lookups = (domain: string) => [
  `https://www.google.com/s2/favicons?domain=${domain}&sz=128`,
  `https://www.google.com/s2/favicons?domain=www.${domain}&sz=128`,
  `https://www.${domain}/apple-touch-icon.png`,
  `https://${domain}/apple-touch-icon.png`,
];

async function icon(domain: string): Promise<Buffer | null> {
  for (const url of lookups(domain)) {
    try {
      const res = await fetch(url, { headers: BROWSER, signal: AbortSignal.timeout(8_000) });
      if (!res.ok) continue; // Google answers 404 with a generic globe
      const input = Buffer.from(await res.arrayBuffer());
      const { width = 0 } = await sharp(input).metadata();
      if (width < 32) continue; // would be a blurry smudge at 40px
      return await sharp(input)
        .resize(SIZE, SIZE, { fit: "inside", withoutEnlargement: true })
        .png({ palette: true, quality: 92, compressionLevel: 9 })
        .toBuffer();
    } catch {
      // Not an image, or no answer: try the next place.
    }
  }
  return null;
}

async function main() {
  const companies: string[] = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
  const dotCom = new Set(DOT_COM);
  fs.mkdirSync(OUT, { recursive: true });
  const saved: string[] = [];
  const missed: string[] = [];
  const queue = companies.flatMap((slug) => {
    const flat = slug.replace(/-/g, "");
    const domain = OTHER[slug] ?? (dotCom.has(flat) ? `${flat}.com` : null);
    if (!domain || fs.existsSync(path.join(OUT, `${slug}.png`))) return []; // delete a file to refresh it
    return [{ slug, domain }];
  });
  await Promise.all(
    Array.from({ length: 12 }, async () => {
      for (let job = queue.pop(); job; job = queue.pop()) {
        const image = await icon(job.domain);
        if (image) {
          fs.writeFileSync(path.join(OUT, `${job.slug}.png`), image);
          saved.push(job.slug);
        } else missed.push(job.slug);
      }
    })
  );
  // The page needs to know which logos exist before it asks for one.
  const have = fs.readdirSync(OUT).map((f) => f.replace(/\.png$/, "")).sort();
  fs.writeFileSync(
    path.join(process.cwd(), "src", "data", "logos.ts"),
    `/** Companies with an icon in public/logos. Written by scripts/fetch-logos.ts. */\nexport const LOGOS = new Set(\n  "${have.join(" ")}".split(" ")\n);\n`
  );
  console.log(`${saved.length} logos saved, ${missed.length} not found: ${missed.sort().join(" ")}`);
}

main();
