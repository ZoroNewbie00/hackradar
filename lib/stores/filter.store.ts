import { create } from "zustand";
import { devtools, subscribeWithSelector } from "zustand/middleware";
import type { HackathonGenre, City, LocationType } from "@/lib/hooks/use-hackathons";

export type SortOption = "closing" | "date" | "prize" | "newest";
export type FeeFilter  = "all" | "free" | "paid";
export type ViewMode   = "grid" | "list";

export interface FilterState {
  // Filter values
  genres:      HackathonGenre[];
  cities:      City[];
  locTypes:    LocationType[];
  fee:         FeeFilter;
  sort:        SortOption;
  search:      string;
  minPrize:    number;
  page:        number;

  // UI state
  view:        ViewMode;
  sidebarOpen: boolean;

  // Actions
  setGenres:      (genres:   HackathonGenre[]) => void;
  toggleGenre:    (genre:    HackathonGenre)   => void;
  setCities:      (cities:   City[])           => void;
  toggleCity:     (city:     City)             => void;
  setLocTypes:    (types:    LocationType[])   => void;
  toggleLocType:  (type:     LocationType)     => void;
  setFee:         (fee:      FeeFilter)        => void;
  setSort:        (sort:     SortOption)       => void;
  setSearch:      (search:   string)           => void;
  setMinPrize:    (amount:   number)           => void;
  setPage:        (page:     number)           => void;
  setView:        (view:     ViewMode)         => void;
  setSidebarOpen: (open:     boolean)          => void;
  clearAll:       ()                           => void;
  applyGenreOnly: (genre:    HackathonGenre)   => void;
  applyPageFilters: (partial: Partial<FilterState>) => void;

  // Derived
  activeFilterCount: () => number;
  toQueryFilters:    () => Record<string, unknown>;
}

const DEFAULTS = {
  genres:      [] as HackathonGenre[],
  cities:      [] as City[],
  locTypes:    [] as LocationType[],
  fee:         "all" as FeeFilter,
  sort:        "closing" as SortOption,
  search:      "",
  minPrize:    0,
  page:        1,
  view:        "grid" as ViewMode,
  sidebarOpen: true,
};

export const useFilterStore = create<FilterState>()(
  devtools(
    subscribeWithSelector((set, get) => ({
      ...DEFAULTS,

      setGenres:      (genres)   => set({ genres,   page: 1 }),
      toggleGenre:    (genre)    => set(s => ({
        genres: s.genres.includes(genre)
          ? s.genres.filter(g => g !== genre)
          : [...s.genres, genre],
        page: 1,
      })),

      setCities:      (cities)   => set({ cities,   page: 1 }),
      toggleCity:     (city)     => set(s => ({
        cities: s.cities.includes(city)
          ? s.cities.filter(c => c !== city)
          : [...s.cities, city],
        page: 1,
      })),

      setLocTypes:    (locTypes) => set({ locTypes, page: 1 }),
      toggleLocType:  (type)     => set(s => ({
        locTypes: s.locTypes.includes(type)
          ? s.locTypes.filter(t => t !== type)
          : [...s.locTypes, type],
        page: 1,
      })),

      setFee:         (fee)      => set({ fee,    page: 1 }),
      setSort:        (sort)     => set({ sort,   page: 1 }),
      setSearch:      (search)   => set({ search, page: 1 }),
      setMinPrize:    (minPrize) => set({ minPrize, page: 1 }),
      setPage:        (page)     => set({ page }),
      setView:        (view)     => set({ view }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),

      clearAll: () => set({ ...DEFAULTS }),

      // Jump straight to one genre, clearing everything else
      applyGenreOnly: (genre) => set({ ...DEFAULTS, genres: [genre] }),

      // Seed a genre page with its own filters. Resets the filter fields so
      // selections made on a previously-visited page don't leak in (the store
      // survives client-side navigation), but deliberately leaves UI state —
      // view mode and sidebar open/closed — as the user left it.
      applyPageFilters: (partial) => set({
        genres:   [],
        cities:   [],
        locTypes: [],
        fee:      DEFAULTS.fee,
        sort:     DEFAULTS.sort,
        search:   "",
        minPrize: 0,
        page:     1,
        ...partial,
      }),

      activeFilterCount: () => {
        const { genres, cities, locTypes, fee, search, minPrize } = get();
        return (
          genres.length +
          cities.length +
          locTypes.length +
          (fee !== "all" ? 1 : 0) +
          (search.trim() ? 1 : 0) +
          (minPrize > 0 ? 1 : 0)
        );
      },

      toQueryFilters: () => {
        const { genres, cities, locTypes, fee, sort, search, minPrize } = get();
        return {
          ...(genres.length   ? { genres }          : {}),
          ...(cities.length   ? { cities }          : {}),
          ...(locTypes.length ? { locTypes }        : {}),
          ...(fee !== "all"   ? { free: fee === "free" } : {}),
          ...(minPrize > 0    ? { minPrize }        : {}),
          ...(search.trim()   ? { q: search.trim() }: {}),
          sort,
        };
      },
    })),
    { name: "hackradar-filters" }
  )
);

// Selector hooks for performance (component only re-renders on relevant slice)
export const useGenreFilter     = () => useFilterStore(s => s.genres);
export const useCityFilter      = () => useFilterStore(s => s.cities);
export const useFeeFilter       = () => useFilterStore(s => s.fee);
export const useSortFilter      = () => useFilterStore(s => s.sort);
export const useSearchFilter    = () => useFilterStore(s => s.search);
export const useActiveFilterCount = () => useFilterStore(s => s.activeFilterCount());
export const useViewMode        = () => useFilterStore(s => s.view);
export const useFilterActions   = () => useFilterStore(s => ({
  toggleGenre:    s.toggleGenre,
  toggleCity:     s.toggleCity,
  toggleLocType:  s.toggleLocType,
  setFee:         s.setFee,
  setSort:        s.setSort,
  setSearch:      s.setSearch,
  setMinPrize:    s.setMinPrize,
  setView:        s.setView,
  clearAll:       s.clearAll,
  applyGenreOnly: s.applyGenreOnly,
  applyPageFilters: s.applyPageFilters,
}));
