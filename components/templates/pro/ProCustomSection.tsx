import Image from 'next/image';
import { CustomSectionStyle, DEFAULT_CUSTOM_SECTION_STYLE } from '@/lib/templates/customSectionStyles';

interface ProCustomSectionProps {
  heading: string;
  body: string;
  style?: CustomSectionStyle;
  imageUrl?: string | null;
}

// Look of each style is in styles.css (.custom-section--<style>)
export default function ProCustomSection({ heading, body, style = DEFAULT_CUSTOM_SECTION_STYLE, imageUrl }: ProCustomSectionProps) {
  if (!heading?.trim() && !body?.trim() && !imageUrl) {
    return null;
  }

  const paragraphs = (body || '').split('\n\n').filter((p) => p.trim());

  return (
    <section className={`section custom-section custom-section--${style}`}>
      {/* Same container width as About/Personal (.section-container), rather
          than the narrower .section-header used for pre-grid intros */}
      <div className="section-container">
        <div className="custom-section-content">
          <div className={`custom-section-grid${imageUrl ? ' custom-section-grid--image' : ''}`}>
            <div className="custom-section-text">
              {heading?.trim() && <h2>{heading}</h2>}
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            {/* Same treatment as the About photos, on the right */}
            {imageUrl && (
              <div className="custom-section-image">
                <Image
                  src={imageUrl}
                  alt={heading?.trim() || 'Section image'}
                  fill
                  sizes="(max-width: 968px) 90vw, 460px"
                  style={{ objectFit: 'cover' }}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
