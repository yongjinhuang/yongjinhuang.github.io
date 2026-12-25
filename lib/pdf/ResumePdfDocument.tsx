/* eslint-disable jsx-a11y/alt-text */
import { Document, Page, View, Text, Image, Link } from '@react-pdf/renderer';
import { FaGithub, FaLinkedin } from 'react-icons/fa';
import {
  FiBookOpen,
  FiCode,
  FiLayers,
  FiTool,
  FiPhone,
  FiMail,
  FiMapPin,
  FiMessageSquare,
  FiExternalLink,
} from 'react-icons/fi';
import { SiLeetcode } from 'react-icons/si';
import type { Locale } from '@/app/i18n/settings';
import type { Translations } from '@/types';
import type { ColorSchemeName } from '@/lib/color-schemes';
import {
  buildSocialLinks,
  formatFullName,
  isCurrentExperience,
  splitTechStack,
} from '@/lib/utils';
import { RESUME_SCHEMES, registerResumeFonts } from './config';
import { renderPdfIcon, renderMarkdownText } from './helpers';
import { createResumeStyles } from './styles';

export { registerResumeFonts };

const SELFIE_ASSET_PATH = '/selfie.webp';

const SOCIAL_ICONS = {
  github: FaGithub,
  linkedin: FaLinkedin,
  leetcode: SiLeetcode,
} as const;

function formatSocialHandle(href: string): string {
  return href.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
}

export interface ResumePdfDocumentProps {
  readonly translations: Translations;
  readonly locale: Locale;
  readonly schemeName: ColorSchemeName;
  readonly assetMap: Record<string, string>;
}

export function ResumePdfDocument({
  translations: t,
  locale,
  schemeName,
  assetMap,
}: ResumePdfDocumentProps) {
  const isZh = locale === 'zh';
  const mainFont = isZh ? ['PlusJakartaSans', 'NotoSansSC'] : 'PlusJakartaSans';
  const monoFont = isZh ? ['JetBrainsMono', 'NotoSansSC'] : 'JetBrainsMono';
  const scheme = RESUME_SCHEMES[schemeName];
  const styles = createResumeStyles(scheme, mainFont, monoFont);

  const fullName = formatFullName(t.intro.name.first, t.intro.name.last);
  const schoolBadge = isZh ? '985 / 双一流' : null;
  const currentLabel = t.experience.currentBadge;

  const experiences = Object.entries(t.experience.company).map(([id, exp]) => ({
    id,
    ...exp,
    isCurrent: isCurrentExperience(exp.period),
  }));

  const skillCategories = [
    { ...t.skills.languages, icon: FiCode },
    { ...t.skills.frameworks, icon: FiLayers },
    { ...t.skills.tools, icon: FiTool },
  ];

  const socialLinks = buildSocialLinks(t.intro.links);

  return (
    <Document title={`${fullName} — ${t.intro.tagline}`} author={fullName}>
      <Page size="A4" wrap={false} style={styles.page}>
        {/* Editorial Masthead */}
        <View style={styles.heroSection}>
          <View style={styles.heroLeft}>
            <View style={styles.heroNameRow}>
              <Text style={styles.heroName}>{fullName}</Text>
              <Text style={styles.heroTagline}>{t.intro.tagline}</Text>
            </View>

            <Text hyphenationPenalty={10000} style={styles.heroBio}>
              {t.intro.introduction}
            </Text>

            <View style={styles.metaGrid}>
              {/* Row 1: Direct Contact & Location */}
              <View style={styles.metaRow}>
                <Link
                  src={`mailto:${t.details.email.value}`}
                  style={styles.metaItem}
                >
                  {renderPdfIcon(FiMail, 8.2, scheme.accent)}
                  <Text style={styles.metaMono}>{t.details.email.value}</Text>
                </Link>

                <View style={styles.metaItem}>
                  {renderPdfIcon(FiPhone, 8.2, scheme.accent)}
                  <Text style={styles.metaMono}>{t.details.phone.value}</Text>
                </View>

                <View style={styles.metaItem}>
                  {renderPdfIcon(FiMessageSquare, 8.2, scheme.accent)}
                  <Text style={styles.metaMono}>
                    {`${t.details.wechat.label}: ${t.details.wechat.value}`}
                  </Text>
                </View>

                <View style={styles.metaItem}>
                  {renderPdfIcon(FiMapPin, 8.2, scheme.accent)}
                  <Text style={styles.metaText}>{t.details.address.value}</Text>
                </View>
              </View>

              {/* Row 2: Education */}
              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  {assetMap['/logo/school.png'] ? (
                    <Image
                      src={assetMap['/logo/school.png']}
                      style={styles.eduLogo}
                    />
                  ) : (
                    renderPdfIcon(FiBookOpen, 8.2, scheme.accent)
                  )}
                  <Text style={styles.eduUniText}>
                    {t.education.university}
                  </Text>
                  {schoolBadge && (
                    <Text style={styles.badgeAccent}>{schoolBadge}</Text>
                  )}
                  <Text hyphenationPenalty={10000} style={styles.eduSubText}>
                    {`· ${t.education.major} (${t.education.period})`}
                  </Text>
                </View>
              </View>

              {/* Row 3: Social Profiles */}
              <View style={styles.metaRow}>
                {socialLinks.map((item) => (
                  <Link key={item.key} src={item.href} style={styles.metaItem}>
                    {renderPdfIcon(SOCIAL_ICONS[item.key], 8.2, '#0f172a')}
                    <Text style={styles.metaMono}>
                      {formatSocialHandle(item.href)}
                    </Text>
                  </Link>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.avatarWrap}>
            {assetMap[SELFIE_ASSET_PATH] && (
              <Image
                src={assetMap[SELFIE_ASSET_PATH]}
                style={styles.avatarImg}
              />
            )}
          </View>
        </View>

        {/* Experience Section — Full-Width Single-Column Rhythm */}
        <View>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t.experience.title}</Text>
            <Text style={styles.sectionTagline}>{t.experience.tagline}</Text>
          </View>
          <View style={styles.expList}>
            {experiences.map((exp, idx) => (
              <View
                key={exp.id}
                style={[
                  styles.expItem,
                  exp.isCurrent ? styles.expItemCurrent : {},
                  idx === experiences.length - 1 ? styles.rowLast : {},
                ]}
              >
                <View style={styles.expHeaderRow}>
                  <View style={styles.expHeaderLeft}>
                    {assetMap[exp.logoUrl] && (
                      <Image
                        src={assetMap[exp.logoUrl]}
                        style={styles.expLogo}
                      />
                    )}
                    <View style={styles.expCompanyNameRow}>
                      <Link src={exp.linkUrl} style={styles.expCompanyName}>
                        {exp.name}
                      </Link>
                      {renderPdfIcon(FiExternalLink, 7, '#94a3b8')}
                    </View>
                    <Text style={styles.expRoleSep}>·</Text>
                    <Text hyphenationPenalty={10000} style={styles.expPosition}>
                      {exp.position}
                    </Text>
                  </View>

                  <View style={styles.expPeriodRow}>
                    <Text style={styles.expPeriod}>{exp.period}</Text>
                    {exp.isCurrent && (
                      <Text style={styles.badgeAccent}>{currentLabel}</Text>
                    )}
                  </View>
                </View>

                <Text hyphenationPenalty={10000} style={styles.expTechText}>
                  {splitTechStack(exp.techStack).join(' · ')}
                </Text>

                <View style={styles.expBullets}>
                  {exp.responsibilities.map((resp, rIdx) => (
                    <View key={rIdx} style={styles.expBulletRow}>
                      <View style={styles.expDot} />
                      <Text
                        hyphenationPenalty={10000}
                        style={styles.expBulletText}
                      >
                        {renderMarkdownText(resp, scheme.accent, monoFont)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Skills Section */}
        <View>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t.skills.title}</Text>
            <Text style={styles.sectionTagline}>{t.skills.tagline}</Text>
          </View>
          <View style={styles.skillsList}>
            {skillCategories.map((cat, idx) => (
              <View
                key={cat.title}
                style={
                  idx === skillCategories.length - 1
                    ? [styles.skillsRow, styles.rowLast]
                    : styles.skillsRow
                }
              >
                <View style={styles.skillsDt}>
                  {renderPdfIcon(cat.icon, 8.5, scheme.accent)}
                  <Text style={styles.skillsDtText}>{cat.title}</Text>
                </View>
                <Text hyphenationPenalty={10000} style={styles.skillsDd}>
                  {cat.value.join(' · ')}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </Page>
    </Document>
  );
}
