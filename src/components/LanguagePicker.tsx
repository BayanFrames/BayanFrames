import React, { useMemo } from 'react';
import { Globe } from 'lucide-react';
import { AppLanguage, SUPPORTED_LANGUAGES, isValidAppLanguage } from '../data/languages';
import { ScrollFadeSelect, ScrollFadeSelectOption } from './ScrollFadeSelect';

interface LanguagePickerProps {
  value: AppLanguage;
  onChange: (lang: AppLanguage) => void;
  ariaLabel?: string;
  searchPlaceholder?: string;
  variant?: 'panel' | 'compact';
  compactCodeOnSmall?: boolean;
  align?: 'start' | 'end';
}

export const LanguagePicker: React.FC<LanguagePickerProps> = ({
  value,
  onChange,
  ariaLabel = 'Language selector',
  searchPlaceholder = 'Search 36 languages...',
  variant = 'panel',
  compactCodeOnSmall = false,
  align = 'end',
}) => {
  const options = useMemo<ScrollFadeSelectOption[]>(
    () =>
      SUPPORTED_LANGUAGES.map((l) => ({
        value: l.code,
        label: l.nativeName,
        description: l.englishName !== l.nativeName ? l.englishName : undefined,
        badge: l.badge,
        searchText: `${l.nativeName} ${l.englishName} ${l.code} ${l.badge}`,
      })),
    []
  );

  return (
    <ScrollFadeSelect
      value={value}
      options={options}
      onChange={(next) => {
        if (isValidAppLanguage(next)) {
          onChange(next);
        }
      }}
      ariaLabel={ariaLabel}
      prefixIcon={
        <Globe
          className="w-3.5 h-3.5 text-[#B8862D] dark:text-[#D4A853] shrink-0"
          aria-hidden="true"
        />
      }
      searchable
      searchPlaceholder={searchPlaceholder}
      variant={variant === 'compact' ? 'compact' : 'default'}
      compactCodeOnSmall={compactCodeOnSmall}
      align={align}
    />
  );
};
