/**
 * Strongly-typed translation definitions
 * These types ensure type safety when accessing translation keys
 */

export interface NavViewModeTranslations {
  groupLabel: string;
  immersive: string;
  immersiveAria: string;
  classic: string;
  classicAria: string;
}

export interface NavTranslations {
  skills: string;
  experience: string;
  contact: string;
  viewMode: NavViewModeTranslations;
}

export interface NameTranslations {
  first: string;
  last: string;
}

export interface LinksTranslations {
  github: string;
  linkedin: string;
  leetcode: string;
}

export interface StatItemTranslations {
  value: string;
  label: string;
}

export interface IntroTranslations {
  greeting: string;
  name: NameTranslations;
  tagline: string;
  viewResume: string;
  hireMe: string;
  introduction: string;
  stats: Array<StatItemTranslations>;
  links: LinksTranslations;
}

export interface SkillCategoryTranslations {
  title: string;
  value: string[];
}

export interface SkillsTranslations {
  title: string;
  tagline: string;
  languages: SkillCategoryTranslations;
  frameworks: SkillCategoryTranslations;
  tools: SkillCategoryTranslations;
}

export interface CompanyExperienceTranslations {
  name: string;
  position: string;
  period: string;
  techStack: string;
  responsibilities: string[];
  logoUrl: string;
  linkUrl: string;
}

export interface ExperienceTranslations {
  title: string;
  tagline: string;
  currentBadge: string;
  company: Record<string, CompanyExperienceTranslations>;
}

export interface ContactDetailTranslations {
  label: string;
  value: string;
}

export interface DetailsTranslations {
  clickToReveal: string;
  copyToClipboard: string;
  copied: string;
  email: ContactDetailTranslations;
  phone: ContactDetailTranslations;
  wechat: ContactDetailTranslations;
  address: ContactDetailTranslations;
}

export interface EducationTranslations {
  title: string;
  university: string;
  major: string;
  period: string;
}

export interface FooterTranslations {
  name: string;
}

export interface StudioStationsTranslations {
  overview: string;
  workstation: string;
  server_rack: string;
  vinyl_arcade: string;
}

export interface StudioVinylTranslations {
  title: string;
  description: string;
  playBeat: string;
  pauseBeat: string;
  arcadeTag: string;
}

export interface ImmersiveTranslations {
  subtitle: string;
  loading: string;
  switchToClassic: string;
  stageHint: string;
  backToRoom: string;
  stations: StudioStationsTranslations;
  vinyl: StudioVinylTranslations;
}

/**
 * Complete translations object type
 */
export interface Translations {
  nav: NavTranslations;
  intro: IntroTranslations;
  skills: SkillsTranslations;
  experience: ExperienceTranslations;
  details: DetailsTranslations;
  education: EducationTranslations;
  footer: FooterTranslations;
  immersive: ImmersiveTranslations;
}
