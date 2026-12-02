import { TemplateData } from '@/lib/templates/types';
import { DEFAULT_SECTION_KEYS, resolveSectionOrder, isCustomKey, customIdFromKey } from '@/lib/templates/sectionOrder';
import ProCustomSection from './ProCustomSection';
import ProNav from './ProNav';
import ProHero from './ProHero';
import ProAbout from './ProAbout';
import ProServices from './ProServices';
import ProReviews from './ProReviews';
import ProFAQs from './ProFAQs';
import ProContact from './ProContact';
import ProPolicies from './ProPolicies';
import ProFooter from './ProFooter';
import './styles.css';

interface ProTemplateProps {
  data: TemplateData;
}

export default function ProTemplate({ data }: ProTemplateProps) {
  const { profile, services, galleryPhotos, faqs, policies, serviceAreas, reviews, customSections, blogHref } = data;

  // Categorize photos
  const featuredPhotos = galleryPhotos.filter((p) => p.category === 'hero');
  const dayToDayPhotos = galleryPhotos.filter((p) => p.category === 'about');

  // Order the reorderable sections (Hero stays first, Footer last)
  const customSectionsById = new Map(customSections.map((section) => [section.id, section]));
  const orderedKeys = resolveSectionOrder(
    profile.section_order,
    DEFAULT_SECTION_KEYS,
    customSections.map((section) => section.id),
  );

  // Simplified navigation - only show About, Services, FAQs, and Contact (in page order)
  const sections: string[] = orderedKeys.filter((key) => {
    switch (key) {
      case 'about': return Boolean(profile.about_business) || dayToDayPhotos.length > 0;
      case 'services': return services.length > 0;
      case 'contact': return true;
      case 'faqs': return faqs.length > 0;
      default: return false;
    }
  });

  const renderSection = (key: string) => {
    if (isCustomKey(key)) {
      const section = customSectionsById.get(customIdFromKey(key));
      return section ? (
        <ProCustomSection key={key} heading={section.heading} body={section.body} style={section.style} imageUrl={section.image_url} />
      ) : null;
    }

    switch (key) {
      case 'about':
        return (
          <ProAbout
            key={key}
            businessName={profile.business_name || profile.display_name}
            aboutBusiness={profile.about_business}
            dayToDayPhotos={dayToDayPhotos}
            ownerName={profile.display_name || `${profile.first_name} ${profile.last_name}`.trim()}
            ownerTitle={profile.personal_tagline}
            ownerBio={profile.about_me}
            profilePhotoUrl={profile.profile_photo_url}
          />
        );
      case 'services':
        return <ProServices key={key} services={services} serviceAreas={serviceAreas} profileServiceArea={profile.service_area} />;
      case 'reviews':
        return <ProReviews key={key} reviews={reviews} />;
      case 'contact':
        return <ProContact key={key} profile={profile} serviceAreas={serviceAreas} services={services} />;
      case 'faqs':
        return <ProFAQs key={key} faqs={faqs} />;
      case 'policies':
        return <ProPolicies key={key} policies={policies} />;
      default:
        return null;
    }
  };

  return (
    <div className="pro-template">
      <ProNav
        businessName={profile.business_name || profile.display_name}
        logoUrl={profile.logo_url || "/logo.svg"}
        sections={sections}
        blogHref={blogHref}
      />

      <ProHero
        businessName={profile.business_name || profile.display_name}
        businessTagline={profile.tagline}
        featuredPhotos={featuredPhotos}
      />

      {orderedKeys.map(renderSection)}

      {/* Footer */}
      <ProFooter profile={profile} sections={sections} serviceAreas={serviceAreas} blogHref={blogHref} />
    </div>
  );
}
