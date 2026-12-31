export type ThemePreset = 'evergreen' | 'ink-wash';

export interface ThemePalette {
  outerBg: string;
  cardBg: string;
  cardBgElevated: string;
  heading: string;
  text: string;
  muted: string;
  accentLine: string;
  heroTitle: string;
  heroFooter: string;
}

export type BulletItem =
  | string
  | {
      text: string;
      children?: string[];
    };

export interface SlidePhoto {
  src: string;
  alt: string;
  objectPosition?: string;
}

export interface CoverDate {
  month: string;
  day: number;
  year: number;
}

export interface IncomeSource {
  label: string;
  amount: number;
  color?: string;
}

export interface FlowItem {
  id?: string;
  label: string;
  /** Dollar amount for a leaf node. Omit when `children` are provided or `autoRemainder` is true. */
  amount?: number;
  /** When true, automatically fills remaining unallocated income so totals always balance. */
  autoRemainder?: boolean;
  color?: string;
  /** Optional breakdown sub-items that auto-sum into this parent node. */
  children?: FlowItem[];
}

export interface FlowScenarioConfig {
  id?: string;
  titleLines: string[];
  totalNodeLabel?: string;
  totalNodeColor?: string;
  incomes: IncomeSource[];
  outflows: FlowItem[];
}

export interface NetWorthPoint {
  /** ISO date string `YYYY-MM-DD` (recommended) or `M/D/YYYY`. */
  date: string;
  value: number;
}

export interface AccountItem {
  name: string;
  balance: number;
  /** Category ID matching an entry in `netWorthBreakdown.categories`. */
  category: string;
  color: string;
}

export interface NetWorthCategoryConfig {
  id: string;
  label: string;
  color: string;
  /** Optional manual balance added on top of matching accounts (e.g. Home Equity). */
  extraAmount?: number;
}

export interface GoalItem {
  title: string;
  description: string;
  photo: SlidePhoto;
}

export interface FinancialReviewConfig {
  id: string;
  year: number;
  label: string;
  isExample?: boolean;
  themePreset?: ThemePreset;
  theme?: Partial<ThemePalette>;
  cover: {
    titleLines: string[];
    date: CoverDate | string;
    heroImage: string;
  };
  yearInReview: {
    title: string;
    bullets: BulletItem[];
    photos: [SlidePhoto, SlidePhoto];
  };
  tailwinds: {
    title: string;
    bullets: BulletItem[];
    photo: SlidePhoto;
  };
  flowDiagrams: FlowScenarioConfig[];
  netWorth: {
    title: string;
    accountLabel?: string;
    history: NetWorthPoint[];
    /** Optional static image override if you prefer a screenshot over the live chart. */
    screenshotSrc?: string;
  };
  netWorthBreakdown: {
    title: string;
    photo: SlidePhoto;
    categories: NetWorthCategoryConfig[];
  };
  accountBreakdown: {
    title: string;
    yAxisMax?: number;
    yAxisStep?: number;
    accounts: AccountItem[];
  };
  goals: {
    titleLines: string[];
    items: GoalItem[];
  };
  headwinds: {
    title: string;
    bullets: BulletItem[];
    photos: [SlidePhoto, SlidePhoto];
  };
  closing: {
    messageLines: string[];
    footer: string;
    heroImage: string;
  };
  dinnerActivity: {
    title: string;
    bullets: BulletItem[];
    photos: [SlidePhoto, SlidePhoto];
  };
}
