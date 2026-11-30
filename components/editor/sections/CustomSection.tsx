'use client';

import { useState } from 'react';
import Image from 'next/image';
import * as Bytescale from '@bytescale/sdk';
import { saveCustomSection, deleteCustomSection } from '@/app/actions/editor';
import { CustomSection as CustomSectionRow } from '@/lib/templates/types';
import { CUSTOM_SECTION_STYLES, CustomSectionStyle, normalizeCustomSectionStyle } from '@/lib/templates/customSectionStyles';
import PhotoUploadModal from '../PhotoUploadModal';
import styles from '../editor.module.css';

// Initialize Bytescale upload manager (same as the About section)
const uploadManager = new Bytescale.UploadManager({
  apiKey: "public_223k2RMDA3XCvtqA2sr4V7rKhoHU"
});

const HEADING_MAX_LENGTH = 100;
const BODY_MAX_LENGTH = 2000;

interface CustomSectionProps {
  section: CustomSectionRow;
  showStyles?: boolean; // template supports the style picker
  showImage?: boolean; // template supports an image beside the text
  onSaved: (section: CustomSectionRow) => void;
  onDeleted: (id: string) => void;
}

// Editor for a single custom section. Each custom section is its own card in
// the editor list (see TemplateEditor), so this only edits one heading + body.
export default function CustomSection({ section, showStyles = false, showImage = false, onSaved, onDeleted }: CustomSectionProps) {
  const [heading, setHeading] = useState(section.heading);
  const [body, setBody] = useState(section.body);
  const savedStyle = normalizeCustomSectionStyle(section.style);
  const [style, setStyle] = useState<CustomSectionStyle>(savedStyle);
  const savedImage = section.image_url || '';
  const [image, setImage] = useState(savedImage); // saved URL, or a data: preview of a new upload
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const hasChanges = heading !== section.heading || body !== section.body || style !== savedStyle || image !== savedImage;

  const handleSave = async () => {
    setSaving(true);
    try {
      let imageUrl = image;
      if (imageFile && image.startsWith('data:')) {
        const { fileUrl } = await uploadManager.upload({ data: imageFile });
        imageUrl = fileUrl;
      }

      const result = await saveCustomSection({
        id: section.id,
        heading,
        body,
        ...(showStyles && { style }),
        ...(showImage && { image_url: imageUrl }),
      });
      setImage(result.customSection.image_url || '');
      setImageFile(null);
      onSaved(result.customSection);
    } catch (error) {
      console.error('Failed to save custom section:', error);
      alert('Failed to save custom section. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this section?')) return;

    try {
      await deleteCustomSection(section.id);
      onDeleted(section.id);
    } catch (error) {
      console.error('Failed to delete custom section:', error);
      alert('Failed to delete custom section. Please try again.');
    }
  };

  const handleCancel = () => {
    setHeading(section.heading);
    setBody(section.body);
    setStyle(savedStyle);
    setImage(savedImage);
    setImageFile(null);
  };

  return (
    <>
      <div className={styles.field}>
        <label className={styles.label}>Heading</label>
        <input
          type="text"
          value={heading}
          onChange={(e) => setHeading(e.target.value)}
          maxLength={HEADING_MAX_LENGTH}
          placeholder="e.g. Why Choose Us"
          className={styles.input}
        />
        <div style={{ fontSize: '13px', color: '#6B7280', marginTop: '6px' }}>
          {heading.length}/{HEADING_MAX_LENGTH} characters
        </div>
      </div>

      <div className={styles.field}>
        <label className={styles.label}>Body text</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={BODY_MAX_LENGTH}
          rows={8}
          placeholder="Write a paragraph or two. Line breaks are preserved."
          className={styles.textarea}
        />
        <div style={{ fontSize: '13px', color: '#6B7280', marginTop: '6px' }}>
          {body.length}/{BODY_MAX_LENGTH} characters
        </div>
      </div>

      {showImage && (
        <div className={styles.field}>
          <label className={styles.label}>Image</label>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '16px' }}>
            <div
              onClick={() => setIsImageModalOpen(true)}
              style={{
                width: '160px',
                aspectRatio: '4/5',
                border: '2px solid #E5E7EB',
                borderRadius: '8px',
                overflow: 'hidden',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {image ? (
                <Image
                  src={image}
                  alt="Section image"
                  width={400}
                  height={500}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <>
                  <div style={{
                    flex: 1,
                    background: '#F9FAFB',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '36px',
                  }}>
                    📷
                  </div>
                  <div style={{
                    padding: '8px',
                    background: 'white',
                    borderTop: '1px solid #E5E7EB',
                    textAlign: 'center',
                    fontSize: '12px',
                    color: '#374151',
                    fontWeight: 500,
                  }}>
                    Upload image
                  </div>
                </>
              )}
            </div>
            {image && (
              <button
                type="button"
                onClick={() => {
                  setImage('');
                  setImageFile(null);
                }}
                className={styles.deleteButton}
              >
                Remove image
              </button>
            )}
          </div>
          <div style={{ fontSize: '13px', color: '#374151', marginTop: '6px' }}>
            Optional. Shown to the right of your text. 4:5 ratio recommended (400x500px min), max 5MB
          </div>
          <PhotoUploadModal
            isOpen={isImageModalOpen}
            onClose={() => setIsImageModalOpen(false)}
            onUpload={(file, preview) => {
              setImage(preview);
              setImageFile(file);
              setIsImageModalOpen(false);
            }}
            aspectRatio="4/5"
            maxSizeMB={5}
          />
        </div>
      )}

      {showStyles && (
        <div className={styles.field}>
          <label className={styles.label}>Style</label>
          <div
            role="radiogroup"
            aria-label="Section style"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}
          >
            {CUSTOM_SECTION_STYLES.map((option) => {
              const selected = style === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setStyle(option.id)}
                  style={{
                    padding: '8px',
                    background: 'white',
                    border: selected ? '2px solid #9185FF' : '1px solid #E5E7EB',
                    boxShadow: selected ? '0 0 0 3px #F1EFFF' : 'none',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{
                    background: option.swatch.background,
                    border: '1px solid rgba(0,0,0,0.06)',
                    borderRadius: '6px',
                    height: '64px',
                    padding: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: '6px',
                    boxSizing: 'border-box',
                  }}>
                    <div style={{ height: '8px', width: '55%', borderRadius: '4px', background: option.swatch.heading }} />
                    <div style={{ height: '5px', width: '90%', borderRadius: '3px', background: option.swatch.text }} />
                    <div style={{ height: '5px', width: '70%', borderRadius: '3px', background: option.swatch.text }} />
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#000000', marginTop: '8px' }}>
                    {option.label}
                  </div>
                  <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '2px', lineHeight: 1.4 }}>
                    {option.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className={styles.buttonGroup}>
        <button onClick={handleDelete} className={styles.deleteButton}>
          Delete Section
        </button>
        <button onClick={handleCancel} disabled={!hasChanges} className="btn-cancel">
          Cancel
        </button>
        <button onClick={handleSave} disabled={!hasChanges || saving} className="btn-save">
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </>
  );
}
