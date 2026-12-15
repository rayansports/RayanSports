export interface OfficialArticle {
  articleNumber: string;
  name: string;
  image: string;
  color: string;
}

export interface OfficialProduct {
  id: string;
  categoryId: string;
  categorySlug: string;
  name: string;
  slug: string;
  image: string;
  description: string;
  features: string[];
  price?: string;
  sku?: string;
  isActive: boolean;
  articles?: OfficialArticle[];
}

export interface OfficialCategory {
  id: string;
  name: string;
  slug: string;
  image: string;
  description: string;
  order: number;
}

export const COMPANY_INFO = {
  name: 'RayanSports',
  tagline: 'Custom Sportswear Manufacturer & Exporters',
  whatsappRaw: '923034707072',
  whatsappDisplay: '+923034707072',
  whatsappFormatted: '+92 303 4707072',
  whatsappHref: 'https://wa.me/923034707072',
  email: 'rayansportsofficial@gmail.com',
  secondaryEmail: 'rayansports@hotmail.com',
  address: 'Islam Nagar, Bounken, Kashmir Road, Sialkot, Pakistan',
} as const;

export const HERO_IMAGES = {
  sportswearShowcase: '/images/hero-team-sportswear.jpg',
  manufacturingFacility: '/images/hero-manufacturing-facility.jpg',
  teamUniforms: '/images/cat-team-uniforms.jpg',
  activewearFitness: '/images/cat-activewear-fitness.jpg',
  casualLeisurewear: '/images/cat-casual-leisurewear.jpg',
  bagsHeadwear: '/images/cat-bags-headwear.jpg',
  americanFootballBasketball: '/images/prod-american-football-basketball.jpg',
  cricketSoccerKits: '/images/prod-cricket-soccer-kits.jpg',
  compressionGymActivewear: '/images/prod-compression-gym-activewear.jpg',
  tracksuitsHoodiesOuterwear: '/images/prod-tracksuits-hoodies-outerwear.jpg',
  sportsDuffelBackpacks: '/images/prod-sports-duffel-backpacks.jpg',
  capsSocksAccessories: '/images/prod-caps-socks-accessories.jpg',
} as const;

export const OFFICIAL_CATEGORIES: OfficialCategory[] = [
  {
    id: 'cat-team-sports-uniforms',
    name: 'Team Sports Uniforms',
    slug: 'team-sports-uniforms',
    image: HERO_IMAGES.teamUniforms,
    description:
      'Pro-grade custom team kits engineered with reinforced flatlock seams, dye-sublimation graphics, and breathable moisture-wicking meshes for leagues and clubs worldwide.',
    order: 1,
  },
  {
    id: 'cat-activewear-fitness',
    name: 'Activewear & Fitness',
    slug: 'activewear-fitness',
    image: HERO_IMAGES.compressionGymActivewear,
    description:
      'Four-way stretch compression garments, gym stringers, performance tees, and studio activewear tailored for high-output athletic training and private label fitness brands.',
    order: 2,
  },
  {
    id: 'cat-casual-leisurewear',
    name: 'Casual & Leisurewear',
    slug: 'casual-leisurewear',
    image: HERO_IMAGES.tracksuitsHoodiesOuterwear,
    description:
      'Custom team tracksuits, heavyweight fleece hoodies, athletic polo shirts, and all-weather outerwear finished with precision embroidery and woven badges.',
    order: 3,
  },
  {
    id: 'cat-bags-luggage',
    name: 'Bags & Luggage',
    slug: 'bags-luggage',
    image: HERO_IMAGES.sportsDuffelBackpacks,
    description:
      'Heavy-duty ballistic nylon sports duffels, team backpacks, travel luggage, and reinforced equipment kit bags with custom club cresting.',
    order: 4,
  },
  {
    id: 'cat-headwear-accessories',
    name: 'Headwear & Accessories',
    slug: 'headwear-accessories',
    image: HERO_IMAGES.capsSocksAccessories,
    description:
      'Custom embroidered caps, knit beanies, grip sports socks, sweatbands, athletic towels, and captain armbands to complete every team kit program.',
    order: 5,
  },
];

export const OFFICIAL_PRODUCTS: OfficialProduct[] = [
  // 1. Team Sports Uniforms (9 products)
  {
    id: 'prod-american-football-uniforms',
    categoryId: 'cat-team-sports-uniforms',
    categorySlug: 'team-sports-uniforms',
    name: 'American Football Uniforms',
    slug: 'american-football-uniforms',
    image: HERO_IMAGES.americanFootballBasketball,
    sku: 'RS-AFU-01',
    isActive: true,
    description:
      'Full-contact American football jerseys and integrated-pad pants built from heavy dazzle cowl, stretch poly-spandex panels, and reinforced triple-needle tackle stitching.',
    features: [
      '280 GSM stretch polyester dazzle & breathable porthole mesh',
      'Tackle-twill, chenille, or edge-to-edge full dye sublimation',
      'Bar-tacked stress zones & double-layer shoulder yokes',
      'Youth & Adult sizing (XS – 5XL) with custom roster numbering',
    ],
  },
  {
    id: 'prod-basketball-uniforms',
    categoryId: 'cat-team-sports-uniforms',
    categorySlug: 'team-sports-uniforms',
    name: 'Basketball Uniforms',
    slug: 'basketball-uniforms',
    image: HERO_IMAGES.americanFootballBasketball,
    sku: 'RS-BBU-02',
    isActive: true,
    description:
      'Lightweight reversible and pro-cut basketball singlets and shorts crafted with airflow pinhole mesh, anti-odor treatment, and fade-proof sublimated trim.',
    features: [
      '160–190 GSM quick-dry interlock & pin-dot athletic mesh',
      'Reversible dual-layer or lightweight single-layer construction',
      'Rib-knit V-neck/round collar and 2-inch branded gripper waistband',
      'Custom tackle-twill or sublimated team wordmarks',
    ],
  },
  {
    id: 'prod-cricket-kits-color-clothing',
    categoryId: 'cat-team-sports-uniforms',
    categorySlug: 'team-sports-uniforms',
    name: 'Cricket Kits & Color Clothing',
    slug: 'cricket-kits-color-clothing',
    image: HERO_IMAGES.cricketSoccerKits,
    sku: 'RS-CKC-03',
    isActive: true,
    description:
      'Test whites and vibrant T20/ODI sublimated cricket playing shirts, trousers, and training vests engineered for long innings in high heat and humidity.',
    features: [
      'UV-protective breathable micromesh underarm ventilation panels',
      'Abrasion-resistant stretch poly trousers with articulated knees',
      'Custom sponsor placement, squad numbers & embroidered club crests',
      'Available in long sleeve, half sleeve, and sleeveless sweater styles',
    ],
  },
  {
    id: 'prod-soccer-football-kits',
    categoryId: 'cat-team-sports-uniforms',
    categorySlug: 'team-sports-uniforms',
    name: 'Soccer / Football Kits',
    slug: 'soccer-football-kits',
    image: HERO_IMAGES.cricketSoccerKits,
    sku: 'RS-SFK-04',
    isActive: true,
    description:
      'Match-grade soccer jerseys, athletic shorts, and goalkeeper padded kits tailored with ergonomic raglan sleeves and laser-cut ventilation.',
    features: [
      '145 GSM ultra-light Dri-Fit jacquard & micro-eyelets fabric',
      'Heat-applied silicone crests, woven patches, or 3D TPU logos',
      'Sublimated fades, pinstripes, and custom collar rib inserts',
      'Includes matching goalkeeper padded jerseys and compression shorts',
    ],
  },
  {
    id: 'prod-baseball-softball-uniforms',
    categoryId: 'cat-team-sports-uniforms',
    categorySlug: 'team-sports-uniforms',
    name: 'Baseball & Softball Uniforms',
    slug: 'baseball-softball-uniforms',
    image: HERO_IMAGES.americanFootballBasketball,
    sku: 'RS-BSU-05',
    isActive: true,
    description:
      'Two-button henley and full button-down baseball jerseys paired with double-knee sliding pants for collegiate, travel, and slowpitch clubs.',
    features: [
      '220 GSM Pro-Warp breathable polyester knit with stain release',
      'Full-button, two-button placket, or v-neck pullover silhouettes',
      'Double-layer reinforced knees and brass-zippered belt loops',
      'Multi-layer tackle twill embroidery and piping accents',
    ],
  },
  {
    id: 'prod-ice-hockey-jerseys',
    categoryId: 'cat-team-sports-uniforms',
    categorySlug: 'team-sports-uniforms',
    name: 'Ice Hockey Jerseys',
    slug: 'ice-hockey-jerseys',
    image: HERO_IMAGES.americanFootballBasketball,
    sku: 'RS-IHJ-06',
    isActive: true,
    description:
      'Heavy-duty pro-cut ice hockey jerseys and matching hockey socks engineered with reinforced elbows, lace-up collars, and optional fight straps.',
    features: [
      '260–310 GSM air-knit and diamond mesh abrasion-resistant body',
      'Double-reinforced elbows and shoulders with lace-up neck gusset',
      'Sublimated or heavy chenille & tackle-twill front crests',
      'Matching sublimated pro hockey socks with velcro tabs',
    ],
  },
  {
    id: 'prod-rugby-uniforms',
    categoryId: 'cat-team-sports-uniforms',
    categorySlug: 'team-sports-uniforms',
    name: 'Rugby Uniforms',
    slug: 'rugby-uniforms',
    image: HERO_IMAGES.americanFootballBasketball,
    sku: 'RS-RGU-07',
    isActive: true,
    description:
      'High-tensile rugby jerseys and heavy canvas/lycra gusset shorts engineered to endure scrums, tackles, and wet-weather club fixtures.',
    features: [
      '300 GSM Pro-Grip stretch polyester that resists tearing',
      'Optional anti-slip silicone chest grip print & GPS pocket',
      'Reinforced loop collar and triple-stitched shoulder seams',
      'Sublimated kit design with zero peeling or cracking',
    ],
  },
  {
    id: 'prod-volleyball-uniforms',
    categoryId: 'cat-team-sports-uniforms',
    categorySlug: 'team-sports-uniforms',
    name: 'Volleyball Uniforms',
    slug: 'volleyball-uniforms',
    image: HERO_IMAGES.cricketSoccerKits,
    sku: 'RS-VBU-08',
    isActive: true,
    description:
      'Long-sleeve and sleeveless indoor volleyball jerseys paired with high-stretch spandex shorts built for unrestricted vertical reach.',
    features: [
      '4-way stretch polyester/spandex jersey blend for agile movement',
      'Contoured raglan sleeves and moisture-dispersing back mesh',
      'Custom libero contrast jersey colors within the same team order',
      'Flatlock anti-chafe seams and vivid full sublimation',
    ],
  },
  {
    id: 'prod-lacrosse-uniforms',
    categoryId: 'cat-team-sports-uniforms',
    categorySlug: 'team-sports-uniforms',
    name: 'Lacrosse Uniforms',
    slug: 'lacrosse-uniforms',
    image: HERO_IMAGES.cricketSoccerKits,
    sku: 'RS-LXU-09',
    isActive: true,
    description:
      'Reversible lacrosse pinnies, shooter shirts, and box/field game uniforms built to fit comfortably over protective pads.',
    features: [
      'Heavy-gauge Duramesh and stretch side-panel gussets',
      'Reversible practice & game uniform configurations',
      'Wide arm openings tailored for shoulder and elbow pads',
      'Fade-resistant dye sublimation for complex club patterns',
    ],
  },

  // 2. Activewear & Fitness (6 products)
  {
    id: 'prod-compression-wear',
    categoryId: 'cat-activewear-fitness',
    categorySlug: 'activewear-fitness',
    name: 'Compression Wear (Tops, Bottoms, Arm Sleeves)',
    slug: 'compression-wear',
    image: HERO_IMAGES.compressionGymActivewear,
    sku: 'RS-CMP-10',
    isActive: true,
    description:
      'Second-skin graduated compression tops, tights, and UV arm sleeves engineered for muscle stabilization, thermal regulation, and rapid recovery.',
    features: [
      '220–250 GSM 82% Polyester / 18% Elastane 4-way stretch knit',
      'Zero-chafe 4-needle 6-thread flatlock seam construction',
      'Sweat-wicking antibacterial finish with UPF 50+ sun protection',
      'Custom silicone hem grippers and high-density heat transfers',
    ],
  },
  {
    id: 'prod-gym-workout-stringers',
    categoryId: 'cat-activewear-fitness',
    categorySlug: 'activewear-fitness',
    name: 'Gym & Workout Stringers / Tank Tops',
    slug: 'gym-workout-stringers-tank-tops',
    image: HERO_IMAGES.compressionGymActivewear,
    sku: 'RS-GWT-11',
    isActive: true,
    description:
      'Y-back bodybuilding stringers, drop-armhole workout tanks, and fitted athletic singlets tailored for fitness brands and supplement labels.',
    features: [
      '95% Combed Cotton / 5% Spandex or lightweight poly-cotton triblend',
      'Raw-edge, bound-collar, and curved scoop-hem options',
      'Puff print, reflective vinyl, or water-based screen printing',
      'Custom woven neck labels and private-label hangtags',
    ],
  },
  {
    id: 'prod-performance-t-shirts',
    categoryId: 'cat-activewear-fitness',
    categorySlug: 'activewear-fitness',
    name: 'Performance T-Shirts (Moisture-wicking)',
    slug: 'performance-t-shirts',
    image: HERO_IMAGES.compressionGymActivewear,
    sku: 'RS-PTS-12',
    isActive: true,
    description:
      'Ultralightweight training tees with laser-perforated back zones, raglan athletic cuts, and rapid-evaporation yarn technology.',
    features: [
      '140–165 GSM moisture-wicking micro-mesh and heather poly jersey',
      'Anti-odor and quick-dry treatment for high-intensity training',
      'Seamless bonded hems and reflective heat-seal branding',
      'Available in slim athletic fit and relaxed studio drape',
    ],
  },
  {
    id: 'prod-fitness-shorts',
    categoryId: 'cat-activewear-fitness',
    categorySlug: 'activewear-fitness',
    name: 'Fitness Shorts (Lycra & Woven)',
    slug: 'fitness-shorts',
    image: HERO_IMAGES.compressionGymActivewear,
    sku: 'RS-FTS-13',
    isActive: true,
    description:
      '2-in-1 woven running shorts with compression liners, stretch cross-training shorts, and zippered pocket gym shorts built for daily workouts.',
    features: [
      'Lightweight 4-way stretch woven ripstop + supportive Lycra liner',
      'Laser-cut hem vents, phone compression pocket & zip security pocket',
      '5-inch, 7-inch, and 9-inch inseam grading options',
      'Metal-tipped internal/external drawcords & custom elastic waistbands',
    ],
  },
  {
    id: 'prod-yoga-pants-active-leggings',
    categoryId: 'cat-activewear-fitness',
    categorySlug: 'activewear-fitness',
    name: 'Yoga Pants & Active Leggings',
    slug: 'yoga-pants-active-leggings',
    image: HERO_IMAGES.activewearFitness,
    sku: 'RS-YPL-14',
    isActive: true,
    description:
      'Squat-proof high-waisted yoga leggings, scrunch-contour tights, and studio flare pants in buttery-soft brushed nylon-spandex.',
    features: [
      '260–280 GSM Nylon/Spandex interlock — 100% non-see-through',
      'Contoured wide compression waistband with hidden key pocket',
      'Gusseted diamond crotch for unrestricted studio mobility',
      'Custom tonal silicone logos and dyed-to-match Pantone shades',
    ],
  },
  {
    id: 'prod-sports-bras',
    categoryId: 'cat-activewear-fitness',
    categorySlug: 'activewear-fitness',
    name: 'Sports Bras',
    slug: 'sports-bras',
    image: HERO_IMAGES.activewearFitness,
    sku: 'RS-SPB-15',
    isActive: true,
    description:
      'Low, medium, and high-impact sports bras featuring breathable power-mesh linings, removable molded cups, and strappy racerback silhouettes.',
    features: [
      'Supportive double-layered nylon/elastane with soft brushed inner band',
      'Moisture-wicking cup pockets with removable breathable pads',
      'Racerback, cross-strap, and zip-front studio styles',
      'Custom jacquard underband branding & private-label packaging',
    ],
  },

  // 3. Casual & Leisurewear (7 products)
  {
    id: 'prod-tracksuits',
    categoryId: 'cat-casual-leisurewear',
    categorySlug: 'casual-leisurewear',
    name: 'Tracksuits (Knitted & Woven)',
    slug: 'tracksuits',
    image: HERO_IMAGES.tracksuitsHoodiesOuterwear,
    sku: 'RS-TRS-16',
    isActive: true,
    description:
      'Team presentation and travel tracksuits crafted in breathable scuba knit, tricot poly, or lightweight crinkle-woven nylon with mesh lining.',
    features: [
      'Knitted poly-tricot / French terry or water-repellent woven micro-twill',
      'Full-zip jackets with stand collars & tapered ankle-zip joggers',
      'Woven club crests, rubber 3D patches, or high-build embroidery',
      'Cut-and-sew color blocking in custom club Pantone colors',
    ],
  },
  {
    id: 'prod-hoodies-sweatshirts',
    categoryId: 'cat-casual-leisurewear',
    categorySlug: 'casual-leisurewear',
    name: 'Hoodies & Sweatshirts',
    slug: 'hoodies-sweatshirts',
    image: HERO_IMAGES.tracksuitsHoodiesOuterwear,
    sku: 'RS-HDS-17',
    isActive: true,
    description:
      'Heavyweight 320–480 GSM brushed fleece and French terry pullover hoodies, zip-up hoodies, and oversized athletic crewnecks.',
    features: [
      '80% Ring-Spun Cotton / 20% Poly Fleece or 100% organic French Terry',
      'Double-lined structured hoods, 2x2 ribbed cuffs, and kangaroo pockets',
      'Puff ink screen print, chenille patches, and satin-stitch embroidery',
      'Pre-shrunk, enzyme-washed finishes for retail-ready softness',
    ],
  },
  {
    id: 'prod-polo-shirts',
    categoryId: 'cat-casual-leisurewear',
    categorySlug: 'casual-leisurewear',
    name: 'Polo Shirts',
    slug: 'polo-shirts',
    image: HERO_IMAGES.casualLeisurewear,
    sku: 'RS-PLS-18',
    isActive: true,
    description:
      'Corporate, golf, and team travel polo shirts in moisture-wicking polyester pique and combed cotton pique with tailored flat-knit collars.',
    features: [
      '180–220 GSM breathable cotton pique or Dri-Fit poly pique',
      'Custom dyed-to-match flat-knit collars and engraved brand buttons',
      'Sublimated shoulder panels or crisp left-chest crest embroidery',
      'Side slit hems with herringbone reinforcement tape',
    ],
  },
  {
    id: 'prod-casual-t-shirts',
    categoryId: 'cat-casual-leisurewear',
    categorySlug: 'casual-leisurewear',
    name: 'Casual T-Shirts',
    slug: 'casual-t-shirts',
    image: HERO_IMAGES.casualLeisurewear,
    sku: 'RS-CTS-19',
    isActive: true,
    description:
      'Everyday streetwear and supporter tees cut in boxy oversized or classic athletic silhouettes using heavyweight combed cotton jersey.',
    features: [
      '180–260 GSM 100% combed ring-spun cotton single jersey',
      'Thick 1-inch ribbed neckline with double-needle coverstitch',
      'DTG, plastisol screen print, discharge, or metallic foil prints',
      'Custom woven hem tags and individual biodegradable polybags',
    ],
  },
  {
    id: 'prod-varsity-bomber-jackets',
    categoryId: 'cat-casual-leisurewear',
    categorySlug: 'casual-leisurewear',
    name: 'Varsity & Bomber Jackets',
    slug: 'varsity-bomber-jackets',
    image: HERO_IMAGES.tracksuitsHoodiesOuterwear,
    sku: 'RS-VBJ-20',
    isActive: true,
    description:
      'Classic collegiate wool-blend and heavy fleece varsity jackets plus satin/nylon flight bombers with custom chenille lettering.',
    features: [
      'Melton wool or 400 GSM fleece body with faux/genuine leather sleeves',
      'Quilted diamond satin lining with internal mobile pocket',
      'Custom striped 2x2 knit collar, cuffs, and waistband',
      'Heavy chenille patches, chain-stitch embroidery, and custom snaps',
    ],
  },
  {
    id: 'prod-windbreakers-rain-jackets',
    categoryId: 'cat-casual-leisurewear',
    categorySlug: 'casual-leisurewear',
    name: 'Windbreakers & Rain Jackets',
    slug: 'windbreakers-rain-jackets',
    image: HERO_IMAGES.casualLeisurewear,
    sku: 'RS-WRJ-21',
    isActive: true,
    description:
      'Packable sideline windbreakers and seam-sealed waterproof rain shells designed for outdoor coaching staffs and wet-weather training.',
    features: [
      'DWR-coated ripstop nylon & breathable PU waterproof membrane',
      'Packable hood, storm flap over YKK zippers, and adjustable bungee hem',
      'Breathable mesh inner lining with back air-vent yoke',
      'Reflective piping and heat-transfer team crests',
    ],
  },
  {
    id: 'prod-puffer-jackets-winter-coats',
    categoryId: 'cat-casual-leisurewear',
    categorySlug: 'casual-leisurewear',
    name: 'Puffer Jackets & Winter Coats',
    slug: 'puffer-jackets-winter-coats',
    image: HERO_IMAGES.tracksuitsHoodiesOuterwear,
    sku: 'RS-PJW-22',
    isActive: true,
    description:
      'Insulated baffled puffer jackets and long sideline stadium coats built with windproof matte nylon shells and lofty synthetic thermal fill.',
    features: [
      'Windproof matte nylon shell with high-loft recycled poly fill',
      'Fleece-lined handwarmer pockets and detachable insulated hood',
      'Two-way heavy-duty front zipper for sideline bench mobility',
      'Rubberized sleeve badges and interior team locker loops',
    ],
  },

  // 4. Bags & Luggage (5 products)
  {
    id: 'prod-sports-duffel-bags',
    categoryId: 'cat-bags-luggage',
    categorySlug: 'bags-luggage',
    name: 'Sports Duffel Bags',
    slug: 'sports-duffel-bags',
    image: HERO_IMAGES.sportsDuffelBackpacks,
    sku: 'RS-SDB-23',
    isActive: true,
    description:
      'All-purpose gym and team travel duffel bags featuring ventilated shoe tunnels, water-resistant base panels, and padded shoulder straps.',
    features: [
      '600D / 900D ballistic polyester with waterproof tarpaulin bottom',
      'Dedicated ventilated footwear compartment & wet/dry side pocket',
      'Heavy-gauge #10 zippers and metal swivel shoulder hardware',
      'Embroidery, rubber patch, or screen-printed team branding',
    ],
  },
  {
    id: 'prod-travel-bags',
    categoryId: 'cat-bags-luggage',
    categorySlug: 'bags-luggage',
    name: 'Travel Bags',
    slug: 'travel-bags',
    image: HERO_IMAGES.sportsDuffelBackpacks,
    sku: 'RS-TRB-24',
    isActive: true,
    description:
      'Structured tournament weekenders and rolling team travel bags designed for airline carry-on compliance and multi-day away fixtures.',
    features: [
      '1680D ripstop nylon exterior with molded protective corner guards',
      'Telescopic luggage handle sleeve and smooth inline skate wheels',
      'Internal compression straps and zippered mesh garment organizers',
      'Custom zipper pulls and woven team ID luggage tags',
    ],
  },
  {
    id: 'prod-athletic-backpacks',
    categoryId: 'cat-bags-luggage',
    categorySlug: 'bags-luggage',
    name: 'Athletic Backpacks',
    slug: 'athletic-backpacks',
    image: HERO_IMAGES.sportsDuffelBackpacks,
    sku: 'RS-ABP-25',
    isActive: true,
    description:
      'Ergonomic athlete and student-team backpacks equipped with padded laptop sleeves, ball/helmet mesh carriers, and dual bottle holsters.',
    features: [
      'Contoured air-mesh padded back panel and load-lifting chest strap',
      'Expandable front ball compartment & fleece-lined valuables pocket',
      'Water-repellent coated outer fabric for wet turf fields',
      '3D embroidered crests and custom reflective striping',
    ],
  },
  {
    id: 'prod-drawstring-gym-bags',
    categoryId: 'cat-bags-luggage',
    categorySlug: 'bags-luggage',
    name: 'Drawstring Gym Bags',
    slug: 'drawstring-gym-bags',
    image: HERO_IMAGES.sportsDuffelBackpacks,
    sku: 'RS-DGB-26',
    isActive: true,
    description:
      'Lightweight cinch sackpacks with reinforced metal grommets, zippered front stash pockets, and full-bleed sublimated or screen-printed faces.',
    features: [
      '210D / 420D PU-coated polyester or breathable mesh center panel',
      'Thick 8mm braided drawcords with PU-reinforced corner eyelets',
      'Hidden zippered outer pocket for keys, mouthguards, and phones',
      'Ideal for youth camps, tournaments, and promotional event packs',
    ],
  },
  {
    id: 'prod-heavy-duty-equipment-kit-bags',
    categoryId: 'cat-bags-luggage',
    categorySlug: 'bags-luggage',
    name: 'Heavy-Duty Equipment Kit Bags',
    slug: 'heavy-duty-equipment-kit-bags',
    image: HERO_IMAGES.sportsDuffelBackpacks,
    sku: 'RS-EKB-27',
    isActive: true,
    description:
      'Oversized team gear bags built for cricket coffins, hockey pads, football helmets, and full-squad matchday balls and cones.',
    features: [
      'Extra-heavy 1000D Cordura & reinforced webbing wrap-around straps',
      'Lockable #10 self-healing zippers and padded bat/stick sleeves',
      'Optional wheeled rigid base rail for heavy team equipment loads',
      'High-visibility team numbering and club logo panels',
    ],
  },

  // 5. Headwear & Accessories (6 products)
  {
    id: 'prod-caps',
    categoryId: 'cat-headwear-accessories',
    categorySlug: 'headwear-accessories',
    name: 'Caps (Snapback, Trucker, Baseball)',
    slug: 'caps',
    image: HERO_IMAGES.capsSocksAccessories,
    sku: 'RS-CAP-28',
    isActive: true,
    description:
      'Structured 5-panel & 6-panel snapbacks, breathable mesh truckers, and curved-brim baseball caps customized with 3D puff embroidery.',
    features: [
      'Heavy brushed cotton twill, performance poly, or wool-acrylic blends',
      'Flat or pre-curved visors with custom underbrim printing',
      'Snapback plastic strap, velcro, or metal buckle closures',
      '3D raised embroidery, woven patches, and custom inner seam tape',
    ],
  },
  {
    id: 'prod-hats',
    categoryId: 'cat-headwear-accessories',
    categorySlug: 'headwear-accessories',
    name: 'Hats (Beanies, Bucket Hats)',
    slug: 'hats',
    image: HERO_IMAGES.capsSocksAccessories,
    sku: 'RS-HAT-29',
    isActive: true,
    description:
      'Jacquard-knit cuffed winter beanies, fleece-lined sideline skulls, and reversible cotton/poly bucket hats for clubs and training camps.',
    features: [
      'Soft-touch 100% acrylic rib knit beanies with optional pom-pom',
      '360-degree sun-shield cricket & sideline bucket hats with chin cord',
      'Jacquard knitted team wordmarks, woven labels & direct embroidery',
      'One-size stretch fit and S/M/L bucket hat grading',
    ],
  },
  {
    id: 'prod-sports-socks',
    categoryId: 'cat-headwear-accessories',
    categorySlug: 'headwear-accessories',
    name: 'Sports Socks (Crew, Ankle, Grip, Knee-High)',
    slug: 'sports-socks',
    image: HERO_IMAGES.capsSocksAccessories,
    sku: 'RS-SCK-30',
    isActive: true,
    description:
      'Cushioned athletic socks across crew, ankle, anti-slip silicone grip, and over-the-calf knee-high cuts with arch compression support.',
    features: [
      'Combed cotton, nylon, and Lycra elastane blend for blister control',
      'High-density silicone anti-slip sole pads on pro grip models',
      'Terry-loop heel/toe cushioning and breathable instep mesh zones',
      'Custom jacquard knit club logos, stripes, and size marks',
    ],
  },
  {
    id: 'prod-sweatbands-headbands',
    categoryId: 'cat-headwear-accessories',
    categorySlug: 'headwear-accessories',
    name: 'Sweatbands & Headbands',
    slug: 'sweatbands-headbands',
    image: HERO_IMAGES.capsSocksAccessories,
    sku: 'RS-SHB-31',
    isActive: true,
    description:
      'Absorbent terry-cotton wristbands, tapered Lycra performance headbands, and tie-back athletic head ties customized in club colors.',
    features: [
      'Plush 80% Cotton terry or silky cooling poly-spandex stretch knit',
      'High-absorption moisture retention for tennis, basketball & running',
      'Custom jacquard weave, silicone print, or flat crest embroidery',
      'Individually carded retail packaging available for private labels',
    ],
  },
  {
    id: 'prod-athletic-towels',
    categoryId: 'cat-headwear-accessories',
    categorySlug: 'headwear-accessories',
    name: 'Athletic Towels',
    slug: 'athletic-towels',
    image: HERO_IMAGES.capsSocksAccessories,
    sku: 'RS-TWL-32',
    isActive: true,
    description:
      'Quick-dry microfiber gym towels, bench cooling towels, and heavyweight ring-spun cotton sidelines towels with custom team weaving.',
    features: [
      '350–500 GSM combed terry cotton or waffle-weave microfiber',
      'Snap-loop carabiner corner or center magnetic clip options',
      'Edge-to-edge full sublimation or jacquard woven border branding',
      'Available in gym (16x27 in), golf, and locker-room bath sizes',
    ],
  },
  {
    id: 'prod-captains-armbands',
    categoryId: 'cat-headwear-accessories',
    categorySlug: 'headwear-accessories',
    name: 'Captains Armbands',
    slug: 'captains-armbands',
    image: HERO_IMAGES.capsSocksAccessories,
    sku: 'RS-CAB-33',
    isActive: true,
    description:
      'Non-slip elastic soccer, rugby, and multi-sport captain armbands with secure hook-and-loop closure and anti-roll internal grip.',
    features: [
      'High-elasticity nylon webbing with reinforced Velcro fastener',
      'Internal anti-slip elastic loop keeps armband secure during sprints',
      'Vivid sublimated flags, club crests, and bold "C" insignia',
      'Youth and Senior adjustable sizing with bulk club pack options',
    ],
  },
];

export function getOfficialCategoryBySlug(slug: string): OfficialCategory | undefined {
  return OFFICIAL_CATEGORIES.find((c) => c.slug === slug);
}

export function getOfficialProductsByCategorySlug(categorySlug: string): OfficialProduct[] {
  return OFFICIAL_PRODUCTS.filter((p) => p.categorySlug === categorySlug);
}

export function getOfficialProductBySlug(
  categorySlug: string,
  productSlug: string
): OfficialProduct | undefined {
  return OFFICIAL_PRODUCTS.find(
    (p) => p.categorySlug === categorySlug && p.slug === productSlug
  );
}
