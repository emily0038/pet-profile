// Template system types

import type { CustomSectionStyle } from './customSectionStyles';

export interface Profile {
  id: string;
  user_id: string;
  email: string;
  email_alt: string;
  domain: string;
  first_name: string;
  last_name: string;
  phone_number: string;
  phone_number_alt: string;
  business_name: string;
  display_name: string;
  profile_photo_url: string;
  logo_url: string;

  // Content fields
  about_me: string;
  personal_tagline: string;
  tagline: string;
  about_business: string;

  // Location
  service_area: string;
  address: string;

  // Pet preferences
  accepts_cats: boolean;
  accepts_dogs: boolean;
  max_weight: number;

  // External links
  booking_link: string;
  instagram_link: string;
  facebook_link: string;
  tiktok_link: string;
  twitter_link: string;
  google_business_link: string;

  // Template
  template_id: string;
  theme: string;

  // Analytics
  google_measurement_id: string;

  // AI visibility
  llms_txt_content: string | null;

  // Section order (null = template default); see lib/templates/sectionOrder.ts
  section_order: string[] | null;

  created_at: string;
  updated_at: string;
}

export interface ServiceMenuItem {
  id: string;
  service_id: string;
  name: string;
  price: string;
  is_add_on_only: boolean;
}

export interface Service {
  id: string;
  profile_id: string;
  type: string;
  description: string;
  photo_url: string;
  menu_items: ServiceMenuItem[];
  created_at: string;
  updated_at: string;
}

export interface GalleryPhoto {
  id: string;
  profile_id: string;
  photo_url: string;
  pet_details: string;
  review: string;
  owner: string;
  category: 'hero' | 'about';
  order: number;
  created_at: string;
  updated_at: string;
}

export interface FAQ {
  id: string;
  profile_id: string;
  question: string;
  answer: string;
  order: number;
  created_at: string;
  updated_at: string;
}

export interface Policy {
  id: string;
  profile_id: string;
  title: string;
  description: string;
  icon: string;
  order: number;
  created_at: string;
  updated_at: string;
}

export interface CustomSection {
  id: string;
  profile_id: string;
  heading: string;
  body: string;
  enabled: boolean;
  style: CustomSectionStyle;
  image_url: string | null;
  order: number;
  created_at: string;
  updated_at: string;
}

export interface ServiceArea {
  id: string;
  profile_id: string;
  name: string;
  description: string;
  order: number;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  profile_id: string;
  pet_name: string;
  photo_url: string;
  owner_name: string;
  review: string
  order: number;
  created_at: string;
  updated_at: string;
}

export interface BlogPost {
  id: string;
  profile_id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TemplateData {
  profile: Profile;
  services: Service[];
  galleryPhotos: GalleryPhoto[];
  faqs: FAQ[];
  policies: Policy[];
  serviceAreas: ServiceArea[];
  reviews: Review[];
  customSections: CustomSection[];
  // Link to the profile's blog, or null when it has no published posts
  blogHref: string | null;
}

export interface TemplateConfig {
  id: string;
  name: string;
  description: string;
  thumbnail: string;
  requiredFields: (keyof Profile)[];
  optionalFields: (keyof Profile)[];
  supportsFeatures: {
    faqs: boolean;
    policies: boolean;
    serviceAreas: boolean;
    teamMembers: boolean;
    gallery: boolean;
    reviews: boolean;
  };
}
