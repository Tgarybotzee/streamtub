export type ContentType = "movie" | "series";

export interface MediaItem {
  id: string;
  title: string;
  contentType: ContentType;
  link: string;
  search?: string;
  genres: string[];
  languages: string[];
  languageBadges: string[];
  imax: boolean;
  year: number;
  quality: string;
  ageRating: string;
  seasonInfo: string;
  poster: string;
  posterAlt?: string;
  posterName: string;
  posterSub: string;
  order: number;
  seriesUrl?: string;
  episodeUrlPattern?: string;
  episodeUrl?: string;
  isCustom?: boolean;
}

export interface FilterOption {
  type: string;
  value: string;
  label: string;
  href: string;
  count?: number;
}

export interface Pagination {
  current: number;
  pages: number;
  next: number | null;
  prev: number | null;
  total: number;
  shownFrom?: number;
  shownTo?: number;
}

export interface CatalogPage {
  path: string;
  rowTitle: string;
  filters: FilterOption[];
  items: MediaItem[];
  pagination: Pagination;
}

export interface SearchResult {
  query: string;
  count: number;
  countText: string;
  noResults: boolean;
  items: MediaItem[];
  pagination: Pagination;
}

export interface CastMember {
  name: string;
  role: string;
}

export interface Provider {
  name: string;
  url: string;
}

export interface MovieDetail {
  id: string;
  title: string;
  year: number;
  rating: string;
  runtime: string;
  overview: string;
  genres: string[];
  cast: CastMember[];
  poster: string;
  backdrop: string;
  watchUrl: string;
  providers: Provider[];
}

export interface Season {
  season: number;
  href: string;
  url: string;
  title: string;
  episodeCount: number;
  year: string;
  episodeUrls: string[];
}

export interface Episode {
  season: number;
  episode: number;
  href: string;
  url: string;
  title: string;
  description: string;
  runtime: string;
}

export interface SeriesDetail {
  id: string;
  title: string;
  numberOfSeasons: number;
  genres: string[];
  description: string;
  poster: string;
  seriesUrl: string;
  episodeUrlPattern: string;
  latestEpisodeUrl: string;
  seasons: Season[];
  episodes: Episode[];
}

export interface EpisodeDetail {
  id: string;
  season: number;
  episode: number;
  url: string;
  episodeName: string;
  episodeNumber: string;
  seasonNumber: string;
  description: string;
  duration: string;
  languages: string[];
  series: {
    name: string;
    numberOfSeasons: number;
    genres: string[];
    url: string;
  };
  nextUrl: string | null;
}

export interface UserConfig {
  bannerUrl: string;
  announcement: string;
  featuredIds: string[];
  disabledIds: string[];
  maintenanceMode: boolean;
  maintenanceMessage: string;
  minVersion: number;
  cacheTtlMinutes: number;
  allowedHosts: string[];
  privacyPolicyUrl: string;
  contactUrl: string;
  updateEnabled: boolean;
  latestVersionCode: number;
  latestVersionName: string;
  apkUrl: string;
  releaseNotes: string;
  forceUpdate: boolean;
}

export interface PopupConfig {
  enabled: boolean;
  title: string;
  message: string;
  actionButtonText: string;
  actionUrl: string;
  dismissible: boolean;
  showOnce: boolean;
  passwordEnabled: boolean;
  password: string;
  unlockButtonText: string;
  unlockUrl: string;
  howToButtonText: string;
  howToOpenUrl: string;
  validityHours: number;
  version: number;
}

export interface CustomEpisodeItem {
  season: number;
  episode: number;
  title: string;
  streamUrl: string;
  runtime: string;
  description: string;
}

export interface CustomCatalogItem {
  id: string;
  title: string;
  contentType: ContentType;
  streamUrl: string;
  posterUrl: string;
  backdropUrl: string;
  year: number;
  rating: string;
  quality: string;
  runtime: string;
  genres: string[];
  languages: string[];
  plot: string;
  cast: string[];
  director: string;
  platform: string;
  featured: boolean;
  episodes: CustomEpisodeItem[];
  createdAt: number;
}

export interface BroadcastNotification {
  id: string;
  title: string;
  body: string;
  deepLink: string;
  imageUrl: string;
  createdAt: number;
}

export type AdSlotId =
  | "home_top"
  | "home_mid"
  | "home_bottom"
  | "browse_top"
  | "search_top"
  | "movie_detail"
  | "series_detail"
  | "watch_player";

export interface AdsConfig {
  enabled: boolean;
  maxPerUser: number;
  maxPlacements: number;
  firstOpenOnly: boolean;
  cooldownHours: number;
  swEnabled: boolean;
  swDomain: string;
  swZoneId: string;
  tagScriptEnabled: boolean;
  tagScriptUrl: string;
  tagZoneId: string;
  enabledSlots: AdSlotId[];
  customBannerUrl: string;
  customClickUrl: string;
  campaignVersion: number;
}

export interface WatchlistEntry {
  id: string;
  title: string;
  poster: string;
  contentType: ContentType;
  year: number;
  quality: string;
  addedAt: number;
}
