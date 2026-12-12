#!/usr/bin/env node
/**
 * Automated Bacteriophage Student Opportunity Sync (Zero-Dependency Node 18+)
 * Fetches multiple academic, funding, community, and industry sources,
 * enforces a strict bacteriophage-only filter, classifies into:
 *   - region: "india" | "abroad"
 *   - sector: "academic" | "private"
 *   - category: "postdoc" | "phd" | "fellowship" | "internship" | "industry"
 * and writes students-data.json for students.html.
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT_FILE = path.join(ROOT, "students-data.json");

// Optional: set a published Google Sheet CSV URL for secretariat-posted openings
const SBRT_STUDENTS_SHEET = process.env.SBRT_STUDENTS_SHEET || "";

// Strict bacteriophage filter (avoids "macrophage" / "autophagy" false positives)
const PHAGE_RE = /\b(bacteriophages?|phages?|phage[- ]?therapy|mycobacteriophages?|prophages?|endolysins?|depolymerases?|virophages?|phage[- ]?display|phage[- ]?biotech)\b/i;

// Opportunity intent filter (used on broad feeds & social posts)
const OPP_RE = /\b(postdoc(?:toral)?|ph\.?d\.?|doctoral|fellowships?|grants?|jrf|srf|research\s+associate|project\s+associate|intern(?:ship)?|scholarships?|opening|openings|vacanc(?:y|ies)|hiring|positions?|job|jobs|career|careers|r&d\s+scientist|join\s+our\s+(?:lab|team)|apply\s+(?:now|by|here)|deadline|travel\s+grant|workshop|summer\s+school)\b/i;

// Pure publication announcement exclusion unless hiring terms also exist
const PAPER_ONLY_RE = /\b(new\s+paper|just\s+published|out\s+now\s+in|preprint|doi\.org)\b/i;
const HIRE_STRONG_RE = /\b(hiring|opening|position|postdoc|phd|jrf|srf|fellowship|internship|vacancy|apply\s+now|job)\b/i;

const INDIA_RE = /\b(india|indian|bharat|varanasi|hisar|delhi|new\s+delhi|mumbai|pune|chennai|kolkata|bengaluru|bangalore|hyderabad|lucknow|chandigarh|bhopal|vellore|kalpakkam|ahmedabad|icmr|dbt|csir|dst|serb|anrf|iisc|iiser|iit|bhu|aiims|icar|nrce|icgeb|jnu|gangagen|vitalis|sbrt|jrf|srf|₹|inr)\b/i;

const PRIVATE_RE = /\b(pvt\.?|private|ltd\.?|inc\.?|llc|gmbh|corp\.?|biotech(?:nologies|nology)?|pharma(?:ceuticals)?|therapeutics|biosciences|diagnostics|startup|company|industry|firm|commercial|r&d\s+scientist|gangagen|vitalis|armata|locus\s+biosciences|eligo|biomx|technophage|micreos|intralytix|fixed\s+phage|phagelux|jafral|adaptive\s+phage|phico|proteon)\b/i;

const COUNTRY_PATTERNS = [
  [/\b(usa|u\.s\.|united\s+states|california|massachusetts|texas|maryland|north\s+carolina|boston|new\s+york|nih|cdc|yale|harvard|stanford|mit|texas\s+a&m)\b/i, "USA"],
  [/\b(uk|u\.k\.|united\s+kingdom|england|scotland|london|oxford|cambridge|edinburgh|warwick|leicester|exeter|glasgow)\b/i, "UK"],
  [/\b(germany|deutschland|berlin|munich|heidelberg|braunschweig|dsmz|helmholtz|max\s+planck|leibniz)\b/i, "Germany"],
  [/\b(switzerland|zurich|zürich|eth|epfl|basel|lausanne|geneva)\b/i, "Switzerland"],
  [/\b(france|paris|pasteur|inrae|cnrs|lyon|marseille)\b/i, "France"],
  [/\b(netherlands|dutch|delft|wageningen|utrecht|leiden|micreos)\b/i, "Netherlands"],
  [/\b(poland|wroclaw|wrocław|warsaw|krakow)\b/i, "Poland"],
  [/\b(belgium|leuven|ghent|brussels|queen\s+astrid)\b/i, "Belgium"],
  [/\b(canada|toronto|mcgill|montreal|ubc|alberta|guelph)\b/i, "Canada"],
  [/\b(australia|melbourne|sydney|monash|queensland|westmead)\b/i, "Australia"],
  [/\b(singapore|nus|ntu|a\*star)\b/i, "Singapore"],
  [/\b(japan|tokyo|kyoto|osaka)\b/i, "Japan"],
  [/\b(europe|eu|marie\s+curie|msca|horizon\s+europe|erc|embo|fems)\b/i, "Europe"]
];

function stripHtml(str) {
  return String(str || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/p>\s*<p>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isPhageRelevant(text) {
  const noTags = String(text || "").replace(/#[a-z0-9_]+/gi, " ");
  return PHAGE_RE.test(noTags);
}

function isOpportunity(text, alwaysOpportunitySource) {
  if (!isPhageRelevant(text)) return false;
  if (alwaysOpportunitySource) return true;
  if (!OPP_RE.test(text)) return false;
  if (PAPER_ONLY_RE.test(text) && !HIRE_STRONG_RE.test(text)) return false;
  return true;
}

function detectRegion(text, url) {
  if (INDIA_RE.test(text) || /\.in(?:\/|$)/i.test(url || "")) return "india";
  return "abroad";
}

function detectCountry(text, region) {
  if (region === "india") return "India";
  for (const [re, label] of COUNTRY_PATTERNS) {
    if (re.test(text)) return label;
  }
  return "International";
}

function detectSector(text, org) {
  const combined = `${text} ${org || ""}`;
  return PRIVATE_RE.test(combined) ? "private" : "academic";
}

function detectCategory(text, sector) {
  if (/\b(postdoc(?:toral)?|research\s+associate|n-?pdf|dbt-?ra|csir-?ra)\b/i.test(text)) return "postdoc";
  if (/\b(ph\.?d\.?|doctoral|jrf|srf|junior\s+research|senior\s+research)\b/i.test(text)) return "phd";
  if (/\b(intern(?:ship)?|summer\s+(?:school|training|research)|project\s+(?:student|trainee|assistant)|workshop)\b/i.test(text)) return "internship";
  if (sector === "private" && /\b(scientist|engineer|associate|bioinformatic|bioprocess|cmc|manufacturing|qa|qc|r&d)\b/i.test(text)) return "industry";
  return "fellowship";
}

function extractXmlTag(block, tag) {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return m ? stripHtml(m[1]) : "";
}

function parseRssItems(xml, sourceName, alwaysOpp = false) {
  const items = [];
  const itemMatches = xml.match(/<(?:item|entry)(?:\s[^>]*)?>[\s\S]*?<\/(?:item|entry)>/gi) || [];
  for (const raw of itemMatches) {
    const title = extractXmlTag(raw, "title");
    let link = extractXmlTag(raw, "link");
    if (!link) {
      const lm = raw.match(/<link[^>]+href=["']([^"']+)["']/i);
      if (lm) link = lm[1];
    }
    const desc = extractXmlTag(raw, "description") || extractXmlTag(raw, "summary") || extractXmlTag(raw, "content");
    const pubDate = extractXmlTag(raw, "pubDate") || extractXmlTag(raw, "published") || extractXmlTag(raw, "updated");
    const combined = `${title} ${desc}`;
    if (!title || !link || !isOpportunity(combined, alwaysOpp)) continue;

    const region = detectRegion(combined, link);
    const sector = detectSector(combined, sourceName);
    items.push({
      id: "rss-" + Buffer.from(link).toString("base64").replace(/[^a-z0-9]/gi, "").slice(0, 14),
      title: title.slice(0, 180),
      org: sourceName,
      region,
      country: detectCountry(combined, region),
      sector,
      category: detectCategory(combined, sector),
      status: "open",
      deadline: "See call",
      posted: pubDate ? new Date(pubDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
      summary: desc.slice(0, 260) + (desc.length > 260 ? "…" : ""),
      source: sourceName,
      url: link
    });
  }
  return items;
}

async function fetchText(url, timeoutMs = 12000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": "SBRT-Student-Sync/1.0 (+https://www.sbrt.in/students.html)" }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(t);
  }
}

async function fetchPhageDirectory() {
  const out = [];
  try {
    const html = await fetchText("https://phage.directory/jobs");
    // Extract job links & nearby text from Phage Directory HTML
    const linkRe = /<a[^>]+href=["'](\/jobs\/[^"'#]+|https?:\/\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let m;
    while ((m = linkRe.exec(html)) !== null) {
      const href = m[1].startsWith("/") ? "https://phage.directory" + m[1] : m[1];
      const text = stripHtml(m[2]);
      if (!text || text.length < 18) continue;
      if (!isOpportunity(text, true) && !href.includes("/jobs/")) continue;
      const region = detectRegion(text, href);
      const sector = detectSector(text, "");
      out.push({
        id: "pd-" + Buffer.from(href).toString("base64").replace(/[^a-z0-9]/gi, "").slice(0, 14),
        title: text.slice(0, 180),
        org: "Phage Directory",
        region,
        country: detectCountry(text, region),
        sector,
        category: detectCategory(text, sector),
        status: "open",
        deadline: "See listing",
        posted: new Date().toISOString().slice(0, 10),
        summary: text.slice(0, 260),
        source: "Phage Directory",
        url: href
      });
    }
  } catch (err) {
    console.warn("Phage Directory fetch skipped:", err.message);
  }
  return out;
}

async function fetchMastodonPhageOpps() {
  const tags = ["bacteriophage", "phage", "phagetherapy"];
  const seen = new Set();
  const out = [];
  for (const tag of tags) {
    try {
      const txt = await fetchText(`https://mastodon.social/api/v1/timelines/tag/${tag}?limit=25`);
      const posts = JSON.parse(txt);
      for (let p of posts) {
        if (p && p.reblog) p = p.reblog;
        if (!p || !p.url || seen.has(p.url)) continue;
        seen.add(p.url);
        const content = stripHtml(p.content);
        if (!isOpportunity(content, false)) continue;
        const region = detectRegion(content, p.url);
        const acct = p.account && p.account.acct ? "@" + p.account.acct : "Mastodon";
        const sector = detectSector(content, acct);
        out.push({
          id: "mstd-" + String(p.id).slice(-12),
          title: content.slice(0, 120) + (content.length > 120 ? "…" : ""),
          org: acct,
          region,
          country: detectCountry(content, region),
          sector,
          category: detectCategory(content, sector),
          status: "open",
          deadline: "Check post",
          posted: String(p.created_at || "").slice(0, 10),
          summary: content.slice(0, 260) + (content.length > 260 ? "…" : ""),
          source: "Open Science Feed",
          url: p.url
        });
      }
    } catch (err) {
      console.warn(`Mastodon #${tag} skipped:`, err.message);
    }
  }
  return out;
}

async function fetchPubMedLabs(query, maxCount = 8) {
  try {
    const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=${maxCount}&sort=date&term=${encodeURIComponent(query)}`;
    const s = JSON.parse(await fetchText(searchUrl));
    const ids = (s.esearchresult && s.esearchresult.idlist) || [];
    if (!ids.length) return [];
    const sumUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id=${ids.join(",")}`;
    const d = JSON.parse(await fetchText(sumUrl));
    const out = [];
    for (const uid of (d.result && d.result.uids) || []) {
      const it = d.result[uid];
      if (!it || !isPhageRelevant(it.title)) continue;
      const au = it.authors || [];
      const lastAuthor = au.length ? au[au.length - 1].name : "";
      const firstAuthor = au.length ? au[0].name : "";
      out.push({
        title: it.title,
        pi: lastAuthor || firstAuthor,
        authors: au.slice(0, 3).map((a) => a.name).join(", ") + (au.length > 3 ? " et al." : ""),
        journal: it.shortjournalname || it.fulljournalname || "PubMed",
        year: (it.pubdate || "").split(" ")[0],
        url: `https://pubmed.ncbi.nlm.nih.gov/${uid}/`
      });
    }
    return out;
  } catch (err) {
    console.warn("PubMed lab radar skipped:", err.message);
    return [];
  }
}

function csvRows(text) {
  const rows = [];
  let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cur += '"'; i++; } else q = false;
      } else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cur); cur = ""; }
    else if (ch === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
    else if (ch !== "\r") cur += ch;
  }
  if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

async function fetchSheetOpenings() {
  if (!SBRT_STUDENTS_SHEET) return [];
  try {
    const csv = await fetchText(SBRT_STUDENTS_SHEET);
    return csvRows(csv).slice(1).map((r, idx) => {
      const title = (r[0] || "").trim();
      const org = (r[1] || "").trim();
      const region = /abroad|international|usa|uk|eu|europe/i.test(r[2] || "") ? "abroad" : "india";
      const country = (r[3] || (region === "india" ? "India" : "International")).trim();
      const sector = /private|firm|biotech|industry/i.test(r[4] || "") ? "private" : "academic";
      const category = (r[5] || "fellowship").trim().toLowerCase();
      const deadline = (r[6] || "Open").trim();
      const summary = (r[7] || "").trim();
      const url = (r[8] || "").trim();
      if (!title || !url || !isPhageRelevant(`${title} ${summary} ${org}`)) return null;
      return {
        id: `sheet-${idx}`,
        title, org, region, country, sector, category,
        status: "open",
        deadline,
        posted: new Date().toISOString().slice(0, 10),
        summary,
        source: "SBRT Secretariat Sheet",
        url
      };
    }).filter(Boolean);
  } catch (err) {
    console.warn("Sheet fetch skipped:", err.message);
    return [];
  }
}

async function main() {
  let existing = { opportunities: [], privateFirms: [], activeLabs: { india: [], abroad: [] } };
  if (fs.existsSync(OUT_FILE)) {
    try { existing = JSON.parse(fs.readFileSync(OUT_FILE, "utf8")); } catch (_) {}
  }

  const rssSources = [
    ["https://indiabioscience.org/jobs/feed", "IndiaBioscience Jobs", true],
    ["https://indiabioscience.org/grants/feed", "IndiaBioscience Grants", true],
    ["https://euraxess.ec.europa.eu/jobs/rss?keywords=bacteriophage", "EURAXESS", true],
    ["https://fems-microbiology.org/feed/", "FEMS Microbiology", false],
    ["https://www.nature.com/naturecareers/rss/jobs", "Nature Careers", true]
  ];

  const rssPromises = rssSources.map(async ([url, label, alwaysOpp]) => {
    try {
      const xml = await fetchText(url);
      return parseRssItems(xml, label, alwaysOpp);
    } catch (err) {
      console.warn(`${label} skipped:`, err.message);
      return [];
    }
  });

  const [sheetItems, pdItems, mstdItems, indiaLabs, abroadLabs, ...rssLists] = await Promise.all([
    fetchSheetOpenings(),
    fetchPhageDirectory(),
    fetchMastodonPhageOpps(),
    fetchPubMedLabs("(bacteriophage[Title] OR phage therapy[Title]) AND India[Affiliation]", 8),
    fetchPubMedLabs("(bacteriophage[Title] OR phage therapy[Title]) NOT India[Affiliation]", 8),
    ...rssPromises
  ]);

  // Keep curated recurring calls from existing file + newly fetched phage items
  const curatedRecurring = (existing.opportunities || []).filter((o) => o.pinned);
  const fetched = [...sheetItems, ...pdItems, ...rssLists.flat(), ...mstdItems];

  const seenUrls = new Set();
  const merged = [];
  for (const item of [...curatedRecurring, ...fetched]) {
    const key = (item.url || item.title || "").toLowerCase().trim();
    if (!key || seenUrls.has(key)) continue;
    seenUrls.add(key);
    merged.push(item);
  }

  const out = {
    updatedAt: new Date().toISOString(),
    filterNote: "Strictly bacteriophage-related fellowships, PhDs, postdocs, internships & private biotech openings.",
    opportunities: merged.slice(0, 48),
    privateFirms: existing.privateFirms || [],
    activeLabs: {
      india: indiaLabs.length ? indiaLabs : (existing.activeLabs && existing.activeLabs.india) || [],
      abroad: abroadLabs.length ? abroadLabs : (existing.activeLabs && existing.activeLabs.abroad) || []
    }
  };

  fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 2) + "\n", "utf8");
  console.log(`Synced ${out.opportunities.length} phage opportunities, ${out.activeLabs.india.length} India labs, ${out.activeLabs.abroad.length} abroad labs.`);
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { isPhageRelevant, isOpportunity, detectRegion, detectSector, detectCategory, parseRssItems };
