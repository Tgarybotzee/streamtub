import type {
  CastMember,
  CatalogPage,
  Episode,
  EpisodeDetail,
  FilterOption,
  MediaItem,
  MovieDetail,
  SearchResult,
  Season,
  SeriesDetail,
} from "./types";

const BASE_URL = "https://play4u.org";
const MOBILE_UA =
  "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36";

async function fetchText(url: string, acceptJson = false): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": MOBILE_UA,
      Accept: acceptJson ? "application/json" : "text/html,application/xhtml+xml",
      "Accept-Language": "en-US,en;q=0.9",
    },
    next: { revalidate: 300 },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from play4u.org`);
  }
  return res.text();
}

function unescapeHtml(input: string): string {
  if (!input || !input.includes("&")) return input || "";
  return input
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, "");
}

function extractAttr(attrs: string, name: string): string {
  const regex = new RegExp(`\\b${name}="([^"]*)"`, "i");
  return attrs.match(regex)?.[1] ?? "";
}

function findLdJsonNode(html: string, typeName: string): Record<string, unknown> | null {
  const regex = /<script\s+type="application\/ld\+json"\s*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    try {
      const root = JSON.parse(match[1].trim());
      if (root?.["@type"] === typeName) return root;
      if (Array.isArray(root?.["@graph"])) {
        const found = root["@graph"].find((n: Record<string, unknown>) => n?.["@type"] === typeName);
        if (found) return found;
      }
    } catch {
      // ignore malformed ld+json block
    }
  }
  return null;
}

function extractAssignedJson(html: string, varName: string): Record<string, unknown> | null {
  const idx = html.indexOf(varName);
  if (idx < 0) return null;
  const start = html.indexOf("{", idx + varName.length);
  if (start < 0) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
    } else {
      if (ch === '"') inString = true;
      else if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          try {
            return JSON.parse(html.slice(start, i + 1));
          } catch {
            return null;
          }
        }
      }
    }
  }
  return null;
}

function formatIsoDuration(iso: string): string {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (!m) return "";
  const h = Number(m[1] || 0);
  const min = Number(m[2] || 0);
  if (h > 0 && min > 0) return `${h}h ${min}m`;
  if (h > 0) return `${h}h`;
  if (min > 0) return `${min}m`;
  return "";
}

export async function fetchCatalog(params: {
  page?: number | null;
  tag?: string | null;
  genre?: string | null;
  lang?: string | null;
  industry?: string | null;
  cat?: string | null;
  type?: string | null;
  platform?: string | null;
}): Promise<CatalogPage> {
  const u = new URL(BASE_URL);
  const effectiveTag = params.tag || params.platform;
  if (params.page) u.searchParams.set("page", String(params.page));
  if (effectiveTag) u.searchParams.set("tag", effectiveTag);
  if (params.genre) u.searchParams.set("genre", params.genre);
  if (params.lang) u.searchParams.set("lang", params.lang);
  if (params.industry) u.searchParams.set("industry", params.industry);
  if (params.cat) u.searchParams.set("cat", params.cat);
  if (params.type) u.searchParams.set("type", params.type);

  const html = await fetchText(u.toString());
  const rowTitleMatch = html.match(/<h1\b[^>]*class="[^"]*\brow-title\b[^"]*"[^>]*>([\s\S]*?)<\/h1>/i);
  const rowTitle = rowTitleMatch ? stripTags(unescapeHtml(rowTitleMatch[1])).trim() : "";

  const items: MediaItem[] = [];
  const cardRegex = /<article\b([^>]*class="[^"]*\bposter-card\b[^"]*"[^>]*)>([\s\S]*?)<\/article>/gi;
  let cardMatch: RegExpExecArray | null;
  let idx = 0;

  while ((cardMatch = cardRegex.exec(html)) !== null) {
    const attrs = cardMatch[1];
    const body = cardMatch[2];

    const title = unescapeHtml(extractAttr(attrs, "data-title"));
    const search = unescapeHtml(extractAttr(attrs, "data-search"));
    const genres = extractAttr(attrs, "data-genres")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const languages = extractAttr(attrs, "data-langs")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const imax = extractAttr(attrs, "data-imax") === "1";
    const year = Number(extractAttr(attrs, "data-year")) || 0;
    const quality = extractAttr(attrs, "data-quality");

    const href = body.match(/<a\b[^>]*class="[^"]*\bposter-link\b[^"]*"[^>]*href="([^"]+)"/i)?.[1] ?? "";
    const isSeries = href.startsWith("/series/");
    const itemId = href.replace(/\/+$/, "").split("/").pop()?.split("?")[0] ?? "";
    const fullLink = href.startsWith("http") ? href : `${BASE_URL}${href}`;

    const poster = body.match(/<img\b[^>]*src="([^"]+)"/i)?.[1] ?? "";
    const posterAlt = unescapeHtml(body.match(/<img\b[^>]*alt="([^"]*)"/i)?.[1] ?? "");
    const ageRating = unescapeHtml(
      body.match(/<span\b[^>]*class="[^"]*\bbadge-age\b[^"]*"[^>]*>([\s\S]*?)<\/span>/i)?.[1]?.trim() ?? "",
    );
    const seasonInfo = unescapeHtml(
      body.match(/<span\b[^>]*class="[^"]*\bbadge-chip\s+(?:badge-season|badge-new-ep)\b[^"]*"[^>]*>([\s\S]*?)<\/span>/i)?.[1]?.trim() ?? "",
    );

    const languageBadges: string[] = [];
    const langRegex = /<span\b[^>]*class="[^"]*\bbadge-chip\s+badge-lang\b[^"]*"[^>]*>([\s\S]*?)<\/span>/gi;
    let lm: RegExpExecArray | null;
    while ((lm = langRegex.exec(body)) !== null) {
      const val = unescapeHtml(lm[1].trim());
      if (val) languageBadges.push(val);
    }

    const posterName =
      unescapeHtml(body.match(/<span\b[^>]*class="poster-name"[^>]*>([\s\S]*?)<\/span>/i)?.[1]?.trim() ?? "") ||
      title;
    const posterSub = unescapeHtml(
      body.match(/<span\b[^>]*class="poster-sub"[^>]*>([\s\S]*?)<\/span>/i)?.[1]?.trim() ?? "",
    );

    if (itemId) {
      items.push({
        id: itemId,
        title: title || posterName,
        contentType: isSeries ? "series" : "movie",
        link: fullLink,
        search,
        genres,
        languages,
        languageBadges,
        imax,
        year,
        quality,
        ageRating,
        seasonInfo,
        poster,
        posterAlt,
        posterName,
        posterSub,
        order: idx++,
        seriesUrl: isSeries ? fullLink : "",
        episodeUrlPattern: isSeries ? `${BASE_URL}/series/${itemId}/s-{season}/ep-{episode}` : "",
        episodeUrl: "",
      });
    }
  }

  const filters: FilterOption[] = [
    { type: "type", value: "movie", label: "Movies", href: "/?type=movie" },
    { type: "type", value: "series", label: "Series", href: "/?type=series" },
  ];

  const sideRegex =
    /<a\b[^>]*class="[^"]*\bside-item\b[^"]*"[^>]*data-filter-(tag|genre|lang|industry)="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let sm: RegExpExecArray | null;
  while ((sm = sideRegex.exec(html)) !== null) {
    const filterType = sm[1];
    const filterVal = sm[2];
    const inner = sm[3];
    const labelRaw = inner.match(/<span\b[^>]*class="side-item-name"[^>]*>([\s\S]*?)<\/span>/i)?.[1] ?? filterVal;
    const label = stripTags(unescapeHtml(labelRaw)).trim();
    const count = Number(inner.match(/<span\b[^>]*class="side-count"[^>]*>(\d+)<\/span>/i)?.[1] ?? 0);
    if (filterVal && label) {
      filters.push({
        type: filterType,
        value: filterVal,
        label,
        href: `/?${filterType}=${filterVal}`,
        count,
      });
    }
  }

  const currentPage = Number(html.match(/<span\b[^>]*class="pager-num is-current"[^>]*>(\d+)<\/span>/i)?.[1] ?? 1);
  let maxPage = currentPage;
  const pagerRegex = /<a\b[^>]*class="pager-num"[^>]*>(\d+)<\/a>/gi;
  let pm: RegExpExecArray | null;
  while ((pm = pagerRegex.exec(html)) !== null) {
    const n = Number(pm[1]);
    if (n > maxPage) maxPage = n;
  }
  const hasNext = /<a\b[^>]*class="pager-btn"[^>]*rel="next"/i.test(html);
  const hasPrev = /<a\b[^>]*class="pager-btn"[^>]*rel="prev"/i.test(html);

  const countMatch = html.match(/<span\b[^>]*class="row-count"[^>]*>\s*(\d+)[–-](\d+)\s+of\s+(\d+)\s*<\/span>/i);
  const shownFrom = countMatch ? Number(countMatch[1]) : items.length ? 1 : 0;
  const shownTo = countMatch ? Number(countMatch[2]) : items.length;
  const total = countMatch ? Number(countMatch[3]) : items.length;

  return {
    path: u.pathname + u.search,
    rowTitle,
    filters,
    items,
    pagination: {
      current: currentPage,
      pages: maxPage,
      next: hasNext ? currentPage + 1 : null,
      prev: hasPrev && currentPage > 1 ? currentPage - 1 : null,
      total,
      shownFrom,
      shownTo,
    },
  };
}

export async function searchPlay4u(query: string, page = 1): Promise<SearchResult> {
  const u = new URL(`${BASE_URL}/api/search.php`);
  u.searchParams.set("q", query.trim());
  u.searchParams.set("per_page", "30");
  u.searchParams.set("page", String(page));

  const body = await fetchText(u.toString(), true);
  const json = JSON.parse(body);
  if (!json.ok) {
    throw new Error(json.error || "Search failed");
  }

  const rawItems: Array<Record<string, unknown>> = Array.isArray(json.items) ? json.items : [];
  const items: MediaItem[] = [];

  rawItems.forEach((obj, i) => {
    const watch = String(obj.watch || "");
    const imdbId = String(obj.imdb_id || obj.key || "");
    const id = imdbId || watch.replace(/\/+$/, "").split("/").pop() || "";
    if (!id) return;

    const mediaType = String(obj.media_type || (watch.startsWith("/series") ? "series" : "movie"));
    const isSeries = mediaType === "series";
    const link = watch.startsWith("http") ? watch : `${BASE_URL}${watch}`;
    const title = String(obj.title || "");
    const poster = String(obj.poster_sm || obj.poster || "");
    const year = Number(obj.year) || 0;
    const langs = Array.isArray(obj.langs) ? obj.langs.map(String) : [];
    const genreSlugs = Array.isArray(obj.genre_slugs) ? obj.genre_slugs.map(String) : [];
    const genreNames = Array.isArray(obj.genre_names) ? obj.genre_names.map(String) : [];
    const seriesBadge = String(obj.series_badge || "");
    const runtime = String(obj.runtime || "");

    items.push({
      id,
      title,
      contentType: isSeries ? "series" : "movie",
      link,
      genres: genreSlugs.length ? genreSlugs : genreNames,
      languages: langs.map((l) => l.toLowerCase()),
      languageBadges: langs,
      imax: Boolean(obj.has_imax),
      year,
      quality: String(obj.quality || ""),
      ageRating: String(obj.age_rating || ""),
      seasonInfo: seriesBadge,
      poster,
      posterAlt: title,
      posterName: title,
      posterSub: [year > 0 ? String(year) : "", seriesBadge || runtime].filter(Boolean).join(" · "),
      order: i,
      seriesUrl: isSeries ? link : "",
      episodeUrlPattern: isSeries ? `${BASE_URL}/series/${id}/s-{season}/ep-{episode}` : "",
    });
  });

  const found = Number(json.found ?? items.length);
  const currentPage = Number(json.page ?? page);
  const totalPages = Math.max(1, Number(json.pages ?? 1));

  return {
    query,
    count: found,
    countText: found === 1 ? "1 title" : `${found} titles`,
    noResults: items.length === 0,
    items,
    pagination: {
      current: currentPage,
      pages: totalPages,
      next: currentPage < totalPages ? currentPage + 1 : null,
      prev: currentPage > 1 ? currentPage - 1 : null,
      total: found,
    },
  };
}

export async function fetchMovieDetail(id: string): Promise<MovieDetail> {
  const cleanId = id.trim();
  const watchUrl = `${BASE_URL}/watch/${cleanId}`;
  const html = await fetchText(watchUrl);
  const ld = findLdJsonNode(html, "Movie") as Record<string, unknown> | null;

  const title =
    (typeof ld?.name === "string" && ld.name) ||
    unescapeHtml(html.match(/<h1\b[^>]*id="vinfoTitle"[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.trim() ?? "");
  const overview =
    (typeof ld?.description === "string" && ld.description) ||
    unescapeHtml(html.match(/<p\b[^>]*id="vinfoOverview"[^>]*>([\s\S]*?)<\/p>/i)?.[1]?.trim() ?? "");
  const year =
    Number(typeof ld?.datePublished === "string" ? ld.datePublished.slice(0, 4) : 0) ||
    Number(html.match(/<span\b[^>]*class="vchip"[^>]*>(\d{4})<\/span>/i)?.[1] ?? 0) ||
    0;

  const genres = Array.isArray(ld?.genre) ? (ld.genre as unknown[]).map(String).filter(Boolean) : [];
  const agg = ld?.aggregateRating as Record<string, unknown> | undefined;
  const ratingVal = Number(agg?.ratingValue);
  const rating =
    !Number.isNaN(ratingVal) && ratingVal > 0
      ? ratingVal.toFixed(1)
      : unescapeHtml(
          html.match(/class="vchip vchip-rating"[^>]*>[\s\S]*?<\/svg>\s*([0-9.]+)\s*<\/span>/i)?.[1]?.trim() ?? "",
        );
  const runtime =
    unescapeHtml(html.match(/<span\b[^>]*id="vinfoDuration"[^>]*>([\s\S]*?)<\/span>/i)?.[1]?.trim() ?? "") ||
    formatIsoDuration(typeof ld?.duration === "string" ? ld.duration : "");

  let poster =
    html.match(/class="vinfo-poster"[^>]*>\s*<img\b[^>]*src="([^"]+)"/i)?.[1] ?? "";
  let backdrop = html.match(/data-land-hq="([^"]+)"/i)?.[1] ?? "";

  if (Array.isArray(ld?.image)) {
    for (const img of ld.image as Array<Record<string, unknown>>) {
      const url = String(img?.contentUrl || img?.url || "");
      const caption = String(img?.caption || "").toLowerCase();
      if (caption.includes("backdrop") && !backdrop) backdrop = url;
      if (caption.includes("poster") && !poster) poster = url;
    }
  }

  const cast: CastMember[] = [];
  if (Array.isArray(ld?.actor)) {
    for (const actor of ld.actor as Array<Record<string, unknown>>) {
      const name = String(actor?.name || "");
      if (name) {
        cast.push({ name, role: String(actor?.characterName || "") });
      }
    }
  }

  return {
    id: cleanId,
    title,
    year,
    rating,
    runtime,
    overview,
    genres,
    cast,
    poster,
    backdrop: backdrop || poster,
    watchUrl,
    providers: [{ name: "Play4u Player", url: watchUrl }],
  };
}

export async function fetchSeriesDetail(id: string): Promise<SeriesDetail> {
  const cleanId = id.trim();
  const seriesUrl = `${BASE_URL}/series/${cleanId}`;
  const html = await fetchText(seriesUrl);

  const obj = extractAssignedJson(html, "window.__PA_SERIES__");
  if (!obj) {
    throw new Error("Could not parse series data from play4u.org");
  }
  const ld = findLdJsonNode(html, "TVSeries") as Record<string, unknown> | null;
  const genres = Array.isArray(ld?.genre) ? (ld.genre as unknown[]).map(String).filter(Boolean) : [];

  const seasonsObj = (obj.seasons as Record<string, Record<string, unknown>>) || {};
  const seasonKeys = Object.keys(seasonsObj).sort((a, b) => Number(a) - Number(b));

  const seasons: Season[] = [];
  const episodes: Episode[] = [];

  for (const sKey of seasonKeys) {
    const sObj = seasonsObj[sKey];
    if (!sObj) continue;
    const sNum = Number(sObj.number ?? sKey) || 1;
    const sSeg = String(sNum).padStart(2, "0");
    const epObjMap = (sObj.episodes as Record<string, Record<string, unknown>>) || {};
    const epKeys = Object.keys(epObjMap).sort((a, b) => Number(a) - Number(b));
    const epUrls: string[] = [];

    for (const epKey of epKeys) {
      const epObj = epObjMap[epKey];
      if (!epObj) continue;
      const epNum = Number(epObj.number ?? epKey) || 1;
      const epSeg = String(epNum).padStart(2, "0");
      const href = `/series/${cleanId}/s-${sSeg}/ep-${epSeg}`;
      const epUrl = `${BASE_URL}${href}`;
      const runtimeMin = Number(epObj.runtime || 0);
      epUrls.push(epUrl);

      episodes.push({
        season: sNum,
        episode: epNum,
        href,
        url: epUrl,
        title: String(epObj.title || `Episode ${epNum}`),
        description: String(epObj.overview || ""),
        runtime: runtimeMin > 0 ? `${runtimeMin}m` : "",
      });
    }

    const firstEpHref = epUrls[0]?.replace(BASE_URL, "") || `/series/${cleanId}`;
    seasons.push({
      season: sNum,
      href: firstEpHref,
      url: `${BASE_URL}${firstEpHref}`,
      title: String(sObj.label || sObj.name || `Season ${sNum}`),
      episodeCount: epKeys.length,
      year: String(sObj.year || ""),
      episodeUrls: epUrls,
    });
  }

  return {
    id: cleanId,
    title: String(obj.title || ""),
    numberOfSeasons: Math.max(seasons.length, Number(ld?.numberOfSeasons || 0)),
    genres,
    description: String(obj.overview || ""),
    poster: String(obj.poster || ""),
    seriesUrl,
    episodeUrlPattern: `${BASE_URL}/series/${cleanId}/s-{season}/ep-{episode}`,
    latestEpisodeUrl: episodes[episodes.length - 1]?.url || "",
    seasons,
    episodes,
  };
}

export async function fetchEpisodeDetail(id: string, season: number, episode: number): Promise<EpisodeDetail> {
  const cleanId = id.trim();
  const sSeg = String(season).padStart(2, "0");
  const epSeg = String(episode).padStart(2, "0");
  const episodeUrl = `${BASE_URL}/series/${cleanId}/s-${sSeg}/ep-${epSeg}`;
  const html = await fetchText(episodeUrl);

  const playJson = extractAssignedJson(html, "window.__PA_PLAY__");
  const playItem = (playJson?.item as Record<string, unknown>) || {};
  const seriesObj = extractAssignedJson(html, "window.__PA_SERIES__");
  const ld = findLdJsonNode(html, "TVSeries") as Record<string, unknown> | null;
  const genres = Array.isArray(ld?.genre) ? (ld.genre as unknown[]).map(String).filter(Boolean) : [];

  const langArr = Array.isArray(playItem.languages) ? (playItem.languages as Array<Record<string, unknown>>) : [];
  const languages = langArr
    .map((l) => String(l.name || l.code || ""))
    .filter(Boolean);

  const runtimeMin = Number(playItem.runtime_minutes || 0);
  const nextHrefMatch = html.match(/<link\b[^>]*rel="next"[^>]*href="([^"]+)"/i)?.[1] ?? null;
  const nextUrl = nextHrefMatch
    ? nextHrefMatch.startsWith("http")
      ? nextHrefMatch
      : `${BASE_URL}${nextHrefMatch}`
    : null;

  const seasonsCount =
    (seriesObj?.seasons ? Object.keys(seriesObj.seasons as object).length : 0) ||
    Number(ld?.numberOfSeasons || 1);

  return {
    id: cleanId,
    season,
    episode,
    url: episodeUrl,
    episodeName: String(playItem.episode_title || playItem.title || `Episode ${episode}`),
    episodeNumber: String(episode),
    seasonNumber: String(season),
    description: String(playItem.overview || ""),
    duration: runtimeMin > 0 ? `${runtimeMin}m` : "",
    languages,
    series: {
      name: String(playItem.show_title || seriesObj?.title || ""),
      numberOfSeasons: seasonsCount,
      genres,
      url: `${BASE_URL}/series/${cleanId}`,
    },
    nextUrl,
  };
}
