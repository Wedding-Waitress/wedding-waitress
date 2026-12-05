import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const cardStyles = readFileSync('src/styles/ProductsCards.css', 'utf8');
const productsSource = readFileSync('src/pages/Products.tsx', 'utf8');

describe('Products Photo & Video Sharing card image', () => {
  it('uses the existing photographic asset only for the Photo & Video Sharing card', () => {
    expect(productsSource).toContain(
      "const PHOTO_VIDEO_SHARING_CARD_IMAGE = '/images/public-heroes/photo-video-sharing.jpg';",
    );
    expect(productsSource).toContain(
      "product.id === 'photo-video-sharing' ? PHOTO_VIDEO_SHARING_CARD_IMAGE : product.image",
    );
  });

  it('uses the requested homepage image proportions with a cover crop', () => {
    expect(productsSource).toContain('className="ww-home-product-media"');
    expect(cardStyles).toContain('aspect-ratio: 3 / 2');
    expect(cardStyles).toContain('object-fit: cover');
    expect(productsSource).toContain('className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"');
  });
});
