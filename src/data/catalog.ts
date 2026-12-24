import type { Barber, GalleryItem, ServiceCategory, ServiceItem } from '../types/booking';

export const SALON_INFO = {
  brand: 'FADE THE BLADE',
  fullName: "Fade The Blade — Men's Salon",
  tagline: 'Sharp Fades. Zero Wait.',
  address: 'Block 8, Clifton (Behind PSO Building, Lilly Bridge Road), Near Teen Talwar, Karachi, Pakistan',
  shortLocation: 'Block 8, Clifton, Near Teen Talwar, Karachi',
  hoursLabel: 'Open Daily, 11:00 AM – 11:00 PM',
  daysLabel: 'Open Daily',
  openHour: 11, // 11:00 AM
  closeHour: 23, // 11:00 PM
  slotStepMinutes: 30,
  phoneDisplay: '0307-2641125',
  whatsappNumber: '923072641125',
  instagramHandle: '@fadetheblade.pk',
  instagramUrl: 'https://instagram.com/fadetheblade.pk',
  staffPin: '1234',
} as const;

export const SERVICE_CATEGORIES: Array<'All' | ServiceCategory> = [
  'All',
  'Haircuts',
  'Beard & Grooming',
  'Packages',
  'Facials & Skin',
];

export const SERVICES: ServiceItem[] = [
  // Haircuts
  {
    id: 'svc-skin-fade',
    name: 'Signature Taper / Skin Fade',
    category: 'Haircuts',
    price: 1500,
    duration: 45,
    description: 'Seamless skin-to-crop blend with foil finish, razor lineup, and matte styling.',
  },
  {
    id: 'svc-classic-cut',
    name: 'Classic Scissor Cut & Wash',
    category: 'Haircuts',
    price: 1200,
    duration: 40,
    description: 'Tailored scissor-over-comb shaping, invigorating scalp wash, and blow-dry finish.',
  },
  {
    id: 'svc-textured-crop',
    name: 'Textured Crop / Curly Fringe Styling',
    category: 'Haircuts',
    price: 1600,
    duration: 45,
    description: 'Point-cut texture and natural curl definition framed to your face structure.',
  },
  {
    id: 'svc-buzz-cut',
    name: 'Buzz Cut & Clean Line-Up',
    category: 'Haircuts',
    price: 800,
    duration: 20,
    description: 'Uniform precision clipper work with crisp forehead, temple, and nape razor detailing.',
  },
  // Beard & Grooming
  {
    id: 'svc-beard-trim',
    name: 'Sculpted Beard Trim & Razor Finish',
    category: 'Beard & Grooming',
    price: 900,
    duration: 30,
    description: 'Balanced density shaping, straight-razor cheek lines, and soothing cedarwood beard oil.',
  },
  {
    id: 'svc-hot-towel-shave',
    name: 'Luxury Hot Towel Shave',
    category: 'Beard & Grooming',
    price: 1200,
    duration: 35,
    description: 'Triple steamed linen towel ritual, badger-brush lather, close straight-razor shave, and cold balm.',
  },
  {
    id: 'svc-beard-colour',
    name: 'Beard Colour / Grey Blending',
    category: 'Beard & Grooming',
    price: 1500,
    duration: 40,
    description: 'Ammonia-free natural tone blending for subtle coverage and sharper jawline framing.',
  },
  // Facials & Skin
  {
    id: 'svc-charcoal-facial',
    name: 'Charcoal Express Detox Facial',
    category: 'Facials & Skin',
    price: 2000,
    duration: 45,
    description: 'Activated charcoal cleanse, steam extraction, pore-tightening clay mask, and SPF hydration.',
  },
  {
    id: 'svc-hydra-glow',
    name: 'Deep Cleansing Hydra Glow',
    category: 'Facials & Skin',
    price: 3500,
    duration: 60,
    description: 'Multi-step exfoliation, vacuum pore polish, serum infusion, and calming cold therapy.',
  },
  // Packages
  {
    id: 'svc-ftb-signature',
    name: 'The Fade The Blade Signature',
    category: 'Packages',
    price: 2200,
    duration: 60,
    description: 'Haircut + Sculpted Beard Trim + Hair Wash with hot towel neck finish.',
  },
  {
    id: 'svc-groom-combo',
    name: 'Groom / Event Ready Combo',
    category: 'Packages',
    price: 4500,
    duration: 90,
    description: 'Cut + Beard Sculpt + Charcoal Express Facial + Event Styling for camera-ready polish.',
  },
];

export const BARBERS: Barber[] = [
  {
    id: 'zain',
    name: 'Zain',
    role: 'Senior Fade Specialist',
    initials: 'ZN',
    specialties: ['Skin Fades', 'Textured Crops'],
    rating: 4.9,
    experience: '8 yrs',
  },
  {
    id: 'hamza',
    name: 'Hamza',
    role: 'Master Barber',
    initials: 'HM',
    specialties: ['Classic Cuts', 'Hot Towel Shaves', 'Beard Sculpting'],
    rating: 4.9,
    experience: '11 yrs',
  },
  {
    id: 'bilal',
    name: 'Bilal',
    role: 'Grooming & Styling Lead',
    initials: 'BL',
    specialties: ['Curly Hair Styling', 'Facials', 'Event Packages'],
    rating: 4.8,
    experience: '7 yrs',
  },
];

export const HERO_IMAGE = '/src/assets/images/hero_fade_the_blade_1798102940300.jpg';

export const GALLERY_ITEMS: GalleryItem[] = [];

export const ANY_BARBER_ID = 'any';

export const SERVICE_MAP: Record<string, ServiceItem> = Object.fromEntries(
  SERVICES.map((service) => [service.id, service])
);

export const BARBER_MAP: Record<string, Barber> = Object.fromEntries(
  BARBERS.map((barber) => [barber.id, barber])
);
