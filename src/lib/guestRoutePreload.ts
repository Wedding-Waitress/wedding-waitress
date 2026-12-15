// Share the route loaders with React.lazy so intent warming reuses the same chunks.
export const loadGuestLookupRoute = () => import('@/pages/GuestLookup');
export const loadVideoWishesRoute = () => import('@/pages/GuestVideoWishes');
export const preloadVideoWishesRoute = () => { void loadVideoWishesRoute().catch(() => {}); };
