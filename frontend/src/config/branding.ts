export interface BrandConfiguration {
  id: string;
  name: string;
  tagline: string;
  subTitle: string;
  description: string;
  logo: {
    symbol: string;
    full: string;
    iconOnly: string;
    width: number;
    height: number;
  };
  favicon: string;
  colors: {
    forestGreen: string;
    deepGreen: string;
    emeraldGreen: string;
    softGreen: string;
    warmIvory: string;
    goldAccent: string;
    primaryText: string;
    secondaryText: string;
    border: string;
  };
  contact: {
    clinicDefaultName: string;
    practitionerDefaultTitle: string;
    supportEmail: string;
  };
  meta: {
    titleTemplate: string;
    defaultKeywords: string[];
  };
}

export const branding: BrandConfiguration = {
  id: 'siddha-health-platform',
  name: process.env.NEXT_PUBLIC_APP_NAME || 'SiddhaCare',
  tagline: 'Traditional Siddha Healing with Digital Care',
  subTitle: 'Siddha Clinical Management System',
  description: 'Enterprise Siddha Clinical Management, Medical Knowledge Base & Patient Care SaaS',
  logo: {
    symbol: '/brand/botanical-leaf-gold.svg',
    full: '/brand/logo-full.svg',
    iconOnly: '/brand/logo-icon.svg',
    width: 180,
    height: 48,
  },
  favicon: '/favicon.ico',
  colors: {
    forestGreen: '#103D2F',
    deepGreen: '#092C23',
    emeraldGreen: '#16834A',
    softGreen: '#E8F3E9',
    warmIvory: '#F7F5EF',
    goldAccent: '#C9A64B',
    primaryText: '#19251F',
    secondaryText: '#77827B',
    border: '#E6E9E3',
  },
  contact: {
    clinicDefaultName: 'SiddhaCare Clinic',
    practitionerDefaultTitle: 'Siddha Physician',
    supportEmail: 'contact@siddhahealth.local',
  },
  meta: {
    titleTemplate: '%s | Siddha Clinical Management System',
    defaultKeywords: ['Siddha', 'Ayush', 'Clinical Management', 'EMR', 'EHR', 'Phytotherapy'],
  },
};

