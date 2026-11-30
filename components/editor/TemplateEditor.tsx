'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { TemplateEditorConfig } from '@/lib/templates/editorConfig';
import { Profile, CustomSection as CustomSectionRow } from '@/lib/templates/types';
import { DEFAULT_SECTION_KEYS, resolveSectionOrder, isCustomKey, customIdFromKey } from '@/lib/templates/sectionOrder';
import { createClient } from '@/utils/supabase/client';
import PoliciesSection from './sections/PoliciesSection';
import ReviewsSection from './sections/ReviewsSection';
import FaqsSection from './sections/FaqsSection';
import ServicesSection from './sections/ServicesSection';
import HeaderSection from './sections/HeaderSection';
import HeroSection from './sections/HeroSection';
import AboutSection from './sections/AboutSection';
import PersonalSection from './sections/PersonalSection';
import ServiceAreasSection from './sections/ServiceAreasSection';
import ContactSection from './sections/ContactSection';
import CustomSection from './sections/CustomSection';
import SaveStatusIndicator from './SaveStatusIndicator';
import { SaveStatus } from '@/hooks/useSaveStatus';
import AppHeader from '@/components/appHeader';
import { updateTheme, saveCustomSection, updateSectionOrder } from '@/app/actions/editor';
import styles from './editor.module.css';

const THEME_OPTIONS = [
  { id: '', label: 'Default', primary: '#1a1a1a', accent: '#fafafa' },
  { id: 'ocean', label: 'Ocean', primary: '#247878', accent: '#E5F5F5' },
  { id: 'sunny', label: 'Sunny', primary: '#D4843F', accent: '#FDF3EB' },
  { id: 'forest', label: 'Forest', primary: '#478557', accent: '#EEF5F0' },
  { id: 'coral', label: 'Coral', primary: '#C9694F', accent: '#FDF0ED' },
];

interface EditorSection {
  id: string;
  title: string;
  subtitle?: string;
  status: 'complete' | 'incomplete' | 'optional' | null;
  isExpanded: boolean;
  isRequired: boolean;
  saveStatus?: { status: SaveStatus; lastSaved: Date | null };
  hasError?: boolean; // For highlighting incomplete required sections
}

// GalleryPhoto type (matching database schema)
interface GalleryPhoto {
  id?: string;
  profile_id?: string;
  photo_url: string;
  category?: string | null;
  order: number;
  created_at?: string;
  updated_at?: string;
}

interface TemplateEditorProps {
  config: TemplateEditorConfig;
  onBack?: () => void;
  onPreview?: () => void;
  previewButtonText?: string;
}

export default function TemplateEditor({ config, onBack, onPreview, previewButtonText = 'View Page' }: TemplateEditorProps) {
  const router = useRouter();
  const [profileData, setProfileData] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Gallery photos state - declared early so it can be used in useEffects
  const [galleryPhotos, setGalleryPhotos] = useState<GalleryPhoto[]>([]);
  const [selectedTheme, setSelectedTheme] = useState<string>('');

  // Custom sections and section order. These live here (rather than inside a
  // section component) because each custom section is its own card in the list.
  const [customSections, setCustomSections] = useState<CustomSectionRow[]>([]);
  const [sectionOrder, setSectionOrder] = useState<string[] | null>(null);
  const [expandedCustomIds, setExpandedCustomIds] = useState<Set<string>>(new Set());
  const [addingCustom, setAddingCustom] = useState(false);
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [dropTargetKey, setDropTargetKey] = useState<string | null>(null);

  // Load profile data on mount
  useEffect(() => {
    async function loadProfile() {
      const supabase = createClient();

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login');
        return;
      }

      // Load user's profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      // Load user's gallery photos
      const { data: galleryPhotos } = await supabase
        .from('gallery_photos')
        .select('*')
        .eq('profile_id', profile?.id)
        .order('"order"', { ascending: true });

      const { data: customSectionRows } = await supabase
        .from('custom_sections')
        .select('*')
        .eq('profile_id', profile?.id)
        .order('"order"', { ascending: true });

      setProfileData(profile);
      setGalleryPhotos(galleryPhotos || []);
      setCustomSections(customSectionRows || []);
      setSectionOrder(profile?.section_order ?? null);
      setSelectedTheme(profile?.theme || '');
      setLoading(false);
    }

    loadProfile();
  }, [router]);

  // Update state when profileData and galleryPhotos are loaded
  useEffect(() => {
    if (!profileData) return;

    // All section data is now loaded within the individual sections
  }, [profileData, galleryPhotos]);

  // Build sections based on config
  const buildSections = (): EditorSection[] => {
    const sections: EditorSection[] = [
      {
        id: 'header',
        title: 'Header',
        subtitle: 'Logo & Business Name',
        status: null,
        isExpanded: false,
        isRequired: true, // Header is always required
      },
      {
        id: 'hero',
        title: 'Hero',
        subtitle: 'Tagline & Photos',
        status: null,
        isExpanded: false,
        isRequired: true, // Hero is always required
      },
      {
        id: 'about',
        title: 'About',
        subtitle: 'Description & Photos of Your Business',
        status: null,
        isExpanded: false,
        isRequired: true, // About is always required
      },
    ];

    if (config.personal.enabled) {
      sections.push({
        id: 'personal',
        title: 'Personal Details',
        subtitle: 'Meet the Owner',
        status: 'optional', // Personal is never required
        isExpanded: false,
        isRequired: false, // Personal is never required
      });
    }

    sections.push({
      id: 'services',
      title: 'Services',
      subtitle: 'Service Offerings & Prices',
      status: 'optional', // Services is never required
      isExpanded: false,
      isRequired: false, // Services is never required
    });

    if (config.serviceAreas.enabled) {
      sections.push({
        id: 'service-areas',
        title: 'Service Areas',
        subtitle: 'Where You Provide Services',
        status: 'optional', // Service Areas is never required
        isExpanded: false,
        isRequired: false, // Service Areas is never required
      });
    }

    sections.push({
      id: 'reviews',
      title: 'Reviews',
      subtitle: 'Testimonials from Current & Previous Clients',
      status: 'optional', // Reviews is never required
      isExpanded: false,
      isRequired: false, // Reviews is never required
    });

    sections.push({
      id: 'contact',
      title: 'Contact',
      subtitle: 'Phone Number & Email',
      status: config.contact.isRequired ? null : 'optional',
      isExpanded: false,
      isRequired: config.contact.isRequired,
    });

    if (config.faqs.enabled) {
      sections.push({
        id: 'faqs',
        title: 'FAQs',
        subtitle: 'Answering Common Questions',
        status: 'optional',
        isExpanded: false,
        isRequired: false,
      });
    }

    if (config.policies.enabled) {
      sections.push({
        id: 'policies',
        title: 'Policies',
        subtitle: 'Business Rules & Protocols',
        status: 'optional',
        isExpanded: false,
        isRequired: false,
      });
    }

    return sections;
  };

  const [sections, setSections] = useState<EditorSection[]>(buildSections());

  // Helper to update section status
  const handleSectionStatusChange = useCallback((sectionId: string, status: 'complete' | 'incomplete' | 'optional' | null) => {
    setSections(prev => prev.map(s =>
      s.id === sectionId ? { ...s, status } : s
    ));
  }, []);

  // Check if all required sections are complete
  const areAllRequiredSectionsComplete = () => {
    return sections
      .filter(s => s.isRequired)
      .every(s => s.status === 'complete');
  };

  // Check if any required section is incomplete
  const hasIncompleteRequiredSections = () => {
    return sections
      .filter(s => s.isRequired)
      .some(s => s.status === 'incomplete');
  };

  // Determine if button should be disabled
  const isPublishButtonDisabled = () => {
    if (previewButtonText === 'Publish') {
      return !areAllRequiredSectionsComplete();
    } else if (previewButtonText === 'View Page') {
      return hasIncompleteRequiredSections();
    }
    return false;
  };

  // Handle preview button click
  const handlePreviewClick = () => {
    if (!isPublishButtonDisabled()) {
      onPreview?.();
    }
  };

  // Helper to update section save status
  const handleSectionSaveStatusChange = useCallback((sectionId: string, saveStatus: { status: SaveStatus; lastSaved: Date | null }) => {
    setSections(prev => prev.map(s =>
      s.id === sectionId ? { ...s, saveStatus } : s
    ));
  }, []);

  const toggleSection = (id: string) => {
    if (isCustomKey(id)) {
      const customId = customIdFromKey(id);
      setExpandedCustomIds(prev => {
        const next = new Set(prev);
        if (next.has(customId)) next.delete(customId);
        else next.add(customId);
        return next;
      });
      return;
    }

    setSections(sections.map(section =>
      section.id === id
        ? { ...section, isExpanded: !section.isExpanded }
        : section
    ));
  };

  // ----- Custom sections -----

  const handleAddCustomSection = async () => {
    setAddingCustom(true);
    try {
      const result = await saveCustomSection({ heading: '', body: '' });
      const created: CustomSectionRow = result.customSection;
      setCustomSections(prev => [...prev, created]);
      setExpandedCustomIds(prev => new Set(prev).add(created.id));
    } catch (error) {
      console.error('Failed to add custom section:', error);
      alert('Failed to add section. Please try again.');
    } finally {
      setAddingCustom(false);
    }
  };

  const handleCustomSectionSaved = (updated: CustomSectionRow) => {
    setCustomSections(prev => prev.map(c => c.id === updated.id ? updated : c));
  };

  const handleCustomSectionDeleted = (id: string) => {
    setCustomSections(prev => prev.filter(c => c.id !== id));
  };

  const handleToggleCustomSection = async (id: string, enabled: boolean) => {
    // Optimistic update, reverted if the save fails
    setCustomSections(prev => prev.map(c => c.id === id ? { ...c, enabled } : c));
    try {
      await saveCustomSection({ id, enabled });
    } catch (error) {
      console.error('Failed to update custom section:', error);
      setCustomSections(prev => prev.map(c => c.id === id ? { ...c, enabled: !enabled } : c));
      alert('Failed to update section. Please try again.');
    }
  };

  // ----- Section order -----

  // Built-in sections that can be placed (Header and Hero always stay on top)
  const movableDefaultKeys = DEFAULT_SECTION_KEYS.filter(key =>
    (key !== 'faqs' || config.faqs.enabled) && (key !== 'policies' || config.policies.enabled)
  );

  const orderedKeys = resolveSectionOrder(
    config.reorderable ? sectionOrder : null,
    movableDefaultKeys,
    config.customSection.enabled ? customSections.map(c => c.id) : [],
  );

  // Editor-only cards that always follow the section they belong to
  const COMPANION_SECTIONS: Record<string, string> = { about: 'personal', services: 'service-areas' };

  interface DisplayItem {
    section: EditorSection;
    orderKey?: string; // set for cards that can be dragged
    custom?: CustomSectionRow;
    companionOf?: string; // title of the section this card is attached to
  }

  const displayItems: DisplayItem[] = [];
  for (const id of ['header', 'hero']) {
    const section = sections.find(s => s.id === id);
    if (section) displayItems.push({ section });
  }
  for (const key of orderedKeys) {
    if (isCustomKey(key)) {
      const custom = customSections.find(c => c.id === customIdFromKey(key));
      if (!custom) continue;
      displayItems.push({
        orderKey: key,
        custom,
        section: {
          id: key,
          title: custom.heading.trim() || 'Untitled section',
          subtitle: custom.enabled ? 'Custom section' : 'Custom section · hidden from your page',
          status: 'optional',
          isExpanded: expandedCustomIds.has(custom.id),
          isRequired: false,
        },
      });
      continue;
    }

    const section = sections.find(s => s.id === key);
    if (section) displayItems.push({ section, orderKey: key });
    const companion = sections.find(s => s.id === COMPANION_SECTIONS[key]);
    if (section && companion) displayItems.push({ section: companion, companionOf: section.title });
  }

  // A card with attached companion cards (About + Personal Details) is one group:
  // it is drawn as a single box and dragged as a unit.
  const displayGroups: DisplayItem[][] = [];
  for (const item of displayItems) {
    if (item.companionOf && displayGroups.length > 0) {
      displayGroups[displayGroups.length - 1].push(item);
    } else {
      displayGroups.push([item]);
    }
  }

  const moveSection = async (fromKey: string, toKey: string) => {
    if (fromKey === toKey) return;
    const from = orderedKeys.indexOf(fromKey);
    const to = orderedKeys.indexOf(toKey);
    if (from < 0 || to < 0) return;

    const next = [...orderedKeys];
    next.splice(from, 1);
    next.splice(to, 0, fromKey);

    const previous = sectionOrder;
    setSectionOrder(next);
    try {
      await updateSectionOrder(next);
    } catch (error) {
      console.error('Failed to save section order:', error);
      setSectionOrder(previous);
      alert('Failed to save the new order. Please try again.');
    }
  };

  const getStatusIcon = (status: 'complete' | 'incomplete' | 'optional' | null) => {
    if (status === null) return '';
    switch (status) {
      case 'complete': return '✓';
      case 'incomplete': return '⚠';
      case 'optional': return '○';
    }
  };

  const getStatusColor = (status: 'complete' | 'incomplete' | 'optional' | null) => {
    if (status === null) return 'transparent';
    switch (status) {
      case 'complete': return '#10B981';
      case 'incomplete': return '#FFD24C';
      case 'optional': return '#9CA3AF';
    }
  };

  // All sections have white background now, matching the reference design

  const renderSectionContent = (sectionId: string) => {
    if (isCustomKey(sectionId)) {
      const customSection = customSections.find((c) => c.id === customIdFromKey(sectionId));
      return customSection ? (
        <CustomSection
          key={customSection.id}
          section={customSection}
          showStyles={config.customSectionStyles}
          showImage={config.customSectionImages}
          onSaved={handleCustomSectionSaved}
          onDeleted={handleCustomSectionDeleted}
        />
      ) : null;
    }

    switch (sectionId) {
      case 'header':
        return (
          <HeaderSection
            config={config}
            onStatusChange={(status) => handleSectionStatusChange('header', status)}
            onSaveStatusChange={(saveStatus) => handleSectionSaveStatusChange('header', saveStatus)}
          />
        );

      case 'hero':
        return (
          <HeroSection
            config={config}
            onStatusChange={(status) => handleSectionStatusChange('hero', status)}
            onSaveStatusChange={(saveStatus) => handleSectionSaveStatusChange('hero', saveStatus)}
          />
        );

      case 'about':
        return (
          <AboutSection
            config={config}
            onStatusChange={(status) => handleSectionStatusChange('about', status)}
            onSaveStatusChange={(saveStatus) => handleSectionSaveStatusChange('about', saveStatus)}
          />
        );

      case 'personal':
        return (
          <PersonalSection
            config={config}
            onSaveStatusChange={(saveStatus) => handleSectionSaveStatusChange('personal', saveStatus)}
          />
        );

      case 'services':
        return (
          <ServicesSection
            config={config}
            onSaveStatusChange={(saveStatus) => handleSectionSaveStatusChange('services', saveStatus)}
          />
        );

      case 'service-areas':
        return (
          <ServiceAreasSection
            config={config}
            onSaveStatusChange={(saveStatus) => handleSectionSaveStatusChange('service-areas', saveStatus)}
          />
        );

      case 'reviews':
        return (
          <ReviewsSection
            config={config}
            onSaveStatusChange={(saveStatus) => handleSectionSaveStatusChange('reviews', saveStatus)}
          />
        );

      case 'contact':
        return (
          <ContactSection
            config={config}
            onSaveStatusChange={(saveStatus) => handleSectionSaveStatusChange('contact', saveStatus)}
          />
        );

      case 'faqs':
        return (
          <FaqsSection
            config={config}
            onSaveStatusChange={(saveStatus) => handleSectionSaveStatusChange('faqs', saveStatus)}
          />
        );

      case 'policies':
        return (
          <PoliciesSection
            config={config}
            onSaveStatusChange={(saveStatus) => handleSectionSaveStatusChange('policies', saveStatus)}
          />
        );

      default:
        return (
          <div style={{
            padding: '40px',
            textAlign: 'center',
            color: '#9CA3AF',
            fontSize: '14px',
          }}>
            {sectionId} section content
          </div>
        );
    }
  };

  // Show loading state while profile data is being fetched
  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#F9FAFB',
      fontFamily: "'Roboto Flex', sans-serif",
    }}>
      {/* App Header */}
      <AppHeader />

      {/* Sticky Toolbar */}
      <div style={{
        position: 'sticky',
        top: 0,
        background: 'white',
        borderBottom: '1px solid #E5E7EB',
        zIndex: 40,
        padding: '16px 32px',
      }}>
        <div style={{
          maxWidth: '900px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '24px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
            <button onClick={onBack} style={{
              background: 'none',
              border: 'none',
              fontSize: '24px',
              cursor: 'pointer',
              color: '#374151',
              padding: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              ←
            </button>
          </div>

          <button
            onClick={handlePreviewClick}
            disabled={isPublishButtonDisabled()}
            style={{
              padding: '10px 20px',
              background: isPublishButtonDisabled() ? '#D1D5DB' : '#9185FF',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              fontSize: '15px',
              fontWeight: 700,
              cursor: isPublishButtonDisabled() ? 'not-allowed' : 'pointer',
              transition: 'background 0.2s',
              opacity: isPublishButtonDisabled() ? 0.6 : 1,
            }}
            onMouseEnter={(e) => {
              if (!isPublishButtonDisabled()) {
                e.currentTarget.style.background = '#7B6FE0';
              }
            }}
            onMouseLeave={(e) => {
              if (!isPublishButtonDisabled()) {
                e.currentTarget.style.background = '#9185FF';
              }
            }}
          >
            {previewButtonText}
          </button>
        </div>
      </div>

      {/* Main content */}
      <div style={{
        maxWidth: '900px',
        margin: '0 auto',
        padding: '32px',
      }}>
        {config.id === 'basic' && (
          <div style={{
            background: 'white',
            borderRadius: '8px',
            marginBottom: '16px',
            overflow: 'hidden',
            border: '1px solid #E5E7EB',
            padding: '24px',
          }}>
            <div style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#000000',
              marginBottom: '4px',
            }}>
              Theme
            </div>
            <div style={{
              fontSize: '14px',
              color: '#6B7280',
              marginBottom: '16px',
            }}>
              Choose a color theme for your website
            </div>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              {THEME_OPTIONS.map((theme) => (
                <button
                  key={theme.id}
                  onClick={async () => {
                    setSelectedTheme(theme.id);
                    await updateTheme(theme.id);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 16px',
                    borderRadius: '8px',
                    border: selectedTheme === theme.id ? '2px solid #9185FF' : '1px solid #E5E7EB',
                    background: selectedTheme === theme.id ? '#F5F3FF' : 'white',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  <div style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    background: theme.primary,
                    flexShrink: 0,
                  }} />
                  <div style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    background: theme.accent,
                    border: '1px solid #E5E7EB',
                    flexShrink: 0,
                  }} />
                  <span style={{
                    fontSize: '14px',
                    fontWeight: 500,
                    color: '#374151',
                  }}>
                    {theme.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {displayGroups.map((group) => {
          const lead = group[0];
          const orderKey = lead.orderKey;
          const isDraggable = Boolean(config.reorderable && orderKey);
          const isDropTarget = dropTargetKey === orderKey && draggingKey !== null && draggingKey !== orderKey;

          return (
          <div
            key={lead.section.id}
            data-section-card
            onDragOver={(e) => {
              if (!draggingKey || !isDraggable) return;
              e.preventDefault();
              if (dropTargetKey !== orderKey) setDropTargetKey(orderKey ?? null);
            }}
            onDrop={(e) => {
              if (!draggingKey || !orderKey) return;
              e.preventDefault();
              const fromKey = draggingKey;
              setDraggingKey(null);
              setDropTargetKey(null);
              moveSection(fromKey, orderKey);
            }}
            style={{
              background: 'white',
              borderRadius: '8px',
              marginBottom: '16px',
              overflow: 'hidden',
              border: group.some(i => i.section.hasError) ? '2px solid #EF4444' : '1px solid #E5E7EB',
              opacity: draggingKey === orderKey ? 0.5 : 1,
              boxShadow: isDropTarget ? '0 0 0 2px #9185FF' : 'none',
            }}
          >
          {group.map((item, index) => {
            const { section, custom, companionOf } = item;
            const rowBackground = companionOf ? '#FAFAFB' : 'white';

            return (
          <div key={section.id} style={{
            borderTop: index > 0 ? '1px solid #E5E7EB' : 'none',
            background: rowBackground,
          }}>
            <div style={{ display: 'flex', alignItems: 'stretch' }}>
            {config.reorderable && (
              // Fixed-width gutter on every row so titles line up whether or not
              // the card can be dragged
              <div style={{
                width: '44px',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {index === 0 && isDraggable && orderKey ? (
                  <div
                    draggable
                    role="button"
                    aria-label={`Drag to reorder ${section.title}`}
                    title="Drag to reorder"
                    onDragStart={(e) => {
                      setDraggingKey(orderKey);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', orderKey);
                      const card = e.currentTarget.closest('[data-section-card]');
                      if (card) e.dataTransfer.setDragImage(card, 20, 20);
                    }}
                    onDragEnd={() => {
                      setDraggingKey(null);
                      setDropTargetKey(null);
                    }}
                    style={{
                      cursor: 'grab',
                      color: '#9CA3AF',
                      fontSize: '20px',
                      lineHeight: 1,
                      userSelect: 'none',
                      padding: '8px',
                    }}
                  >
                    ⠿
                  </div>
                ) : companionOf ? (
                  <span aria-hidden="true" style={{ color: '#B8B0FF', fontSize: '18px' }}>↳</span>
                ) : null}
              </div>
            )}
            <button onClick={() => toggleSection(section.id)} style={{
              flex: 1,
              minWidth: 0,
              padding: '20px 24px',
              background: rowBackground,
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              transition: 'background 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#F9FAFB';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = rowBackground;
            }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  background: getStatusColor(section.status),
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '18px',
                  fontWeight: 600,
                  flexShrink: 0,
                }}>
                  {getStatusIcon(section.status)}
                </div>
                <div style={{ textAlign: 'left' }}>
                  <div style={{
                    fontFamily: "'Roboto Slab', serif",
                    fontSize: '18px',
                    fontWeight: 600,
                    color: '#000000',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                  }}>
                    <span>
                      {section.title}
                      {section.isRequired && <span style={{ color: '#EF4444' }}> *</span>}
                    </span>
                    {companionOf && (
                      <span style={{
                        display: 'inline-block',
                        background: '#F1EFFF',
                        color: '#5B4FC6',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: 500,
                      }}>
                        Part of {companionOf}
                      </span>
                    )}
                    {section.status === 'optional' && (
                      <span style={{
                        display: 'inline-block',
                        background: '#F3F4F6',
                        color: '#6B7280',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: 500,
                      }}>
                        Optional
                      </span>
                    )}
                    {section.saveStatus && (
                      <SaveStatusIndicator
                        status={section.saveStatus.status}
                      />
                    )}
                  </div>
                  {section.subtitle && (
                    <div style={{
                      fontSize: '14px',
                      color: '#6B7280',
                      marginTop: '4px',
                    }}>
                      {section.subtitle}
                    </div>
                  )}
                </div>
              </div>
              <div style={{
                fontSize: '20px',
                color: '#6B7280',
                transform: section.isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s',
              }}>
                ⌄
              </div>
            </button>
            {custom && (
              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '0 24px 0 8px',
                fontSize: '13px',
                color: '#6B7280',
                cursor: 'pointer',
                flexShrink: 0,
              }}>
                <span>{custom.enabled ? 'On' : 'Off'}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={custom.enabled}
                  aria-label={`Show ${section.title} on your page`}
                  onClick={() => handleToggleCustomSection(custom.id, !custom.enabled)}
                  style={{
                    position: 'relative',
                    width: '40px',
                    height: '22px',
                    borderRadius: '11px',
                    border: 'none',
                    background: custom.enabled ? '#9185FF' : '#D1D5DB',
                    cursor: 'pointer',
                    transition: 'background 0.2s',
                    padding: 0,
                  }}
                >
                  <span style={{
                    position: 'absolute',
                    top: '2px',
                    left: custom.enabled ? '20px' : '2px',
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    background: 'white',
                    transition: 'left 0.2s',
                  }} />
                </button>
              </label>
            )}
            </div>

            <div style={{
              display: section.isExpanded ? 'block' : 'none',
              padding: '24px',
              borderTop: '1px solid #E5E7EB',
            }}>
              {renderSectionContent(section.id)}
            </div>
          </div>
            );
          })}
          </div>
          );
        })}

        {config.customSection.enabled && (
          <button
            onClick={handleAddCustomSection}
            disabled={addingCustom}
            className={styles.addButton}
          >
            <span style={{ fontSize: '18px' }}>+</span>
            <span>{addingCustom ? 'Adding...' : 'Add Custom Section'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
