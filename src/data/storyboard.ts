import type { CameraPreset, StoryboardShot } from '../types/studio';

export const ORIGINAL_STORYBOARD_URL =
  '/assets/aistudio/Cinematic_Motorcycle_Storyboard_Grid_f822c2d1.png';

export const MASTER_PROMPT =
  'Cinematic 9:16 vertical motorcycle reel of a matte black Jawa bobber-style motorcycle with a tan leather solo seat, gold pinstripe tank badge, spoked wheels, round LED headlamp, and a raw air-cooled engine. Golden-hour lighting, warm orange and teal color grade, shallow depth of field, rich film grain, ultra-realistic 4K, smooth gimbal camera movement, dramatic and premium mood. Winding mountain road in the background. No people, no text overlays, no watermarks. Consistent bike design in every shot.';

export const STORYBOARD_SHOTS: StoryboardShot[] = [
  {
    id: '01',
    index: 1,
    title: 'Full Side Profile',
    caption: 'Showcasing the complete silhouette.',
    cameraMove: 'Slow lateral dolly tracking left to right',
    lensNote: '50mm · f/2.0 · Horizon Level',
    imageUrl: '/assets/shots/shot-01.jpg',
    gimbalClass: 'pan',
    suggestedPrompt:
      'Slow lateral gimbal dolly across the full side profile of the parked matte black Jawa bobber at golden hour, warm low sun glowing behind distant mountain ridges, shallow depth of field, rich 35mm film grain.',
  },
  {
    id: '02',
    index: 2,
    title: 'Front Close-Up',
    caption: 'Highlighting the headlamp & handlebar.',
    cameraMove: 'Smooth orbital push around round LED headlamp',
    lensNote: '85mm · f/1.8 · Hero Angle',
    imageUrl: '/assets/shots/shot-02.jpg',
    gimbalClass: 'push',
    suggestedPrompt:
      'Smooth orbital gimbal push toward the illuminated round LED headlamp and blacked-out handlebars, warm golden-hour rim light catching the matte black tank and gold Jawa pinstripe badge.',
  },
  {
    id: '03',
    index: 3,
    title: 'Rear Three-Quarter',
    caption: 'Emphasizing the wide tyre & tail section.',
    cameraMove: 'Low-slung arc revealing tail lamp and tan solo seat',
    lensNote: '35mm · f/2.2 · Low Rear',
    imageUrl: '/assets/shots/shot-03.jpg',
    gimbalClass: 'tilt',
    suggestedPrompt:
      'Low rear three-quarter gimbal arc sweeping upward past the wide treaded rear tyre, glowing red tail light, and hand-stitched tan leather solo seat against teal mountain dusk.',
  },
  {
    id: '04',
    index: 4,
    title: 'Fuel Tank Detail',
    caption: 'Fuel tank with classic branding.',
    cameraMove: 'Macro slider glide over gold pinstripe badge',
    lensNote: '100mm Macro · f/2.0',
    imageUrl: '/assets/shots/shot-04.jpg',
    gimbalClass: 'push',
    suggestedPrompt:
      'Intimate macro gimbal glide across the satin matte black teardrop fuel tank and embossed gold pinstripe Jawa emblem, warm golden specular reflection rolling slowly across the metal curvature.',
  },
  {
    id: '05',
    index: 5,
    title: "Rider's Perspective",
    caption: 'View from the seat.',
    cameraMove: 'Subtle forward float over gauge toward winding pass',
    lensNote: '28mm · f/2.8 · Cockpit POV',
    imageUrl: '/assets/shots/shot-05.jpg',
    gimbalClass: 'push',
    suggestedPrompt:
      'Driverless cockpit perspective drifting smoothly over the matte black fuel tank and analog dial toward the sunlit winding mountain road curving through golden hills ahead.',
  },
  {
    id: '06',
    index: 6,
    title: 'Low-Angle Stance',
    caption: 'Making it look powerful and rugged.',
    cameraMove: 'Ground-level crane rise along front fork',
    lensNote: '24mm · f/2.4 · Hero Low',
    imageUrl: '/assets/shots/shot-06.jpg',
    gimbalClass: 'tilt',
    suggestedPrompt:
      'Dramatic ground-level gimbal crane rising from the asphalt up the spoked front wheel and forks toward the glowing round LED headlamp under a sweeping golden-hour sky.',
  },
  {
    id: '07',
    index: 7,
    title: 'Rear Wheel & Brake',
    caption: 'Showcasing the suspension & brake.',
    cameraMove: 'Precision track across wire spokes and drilled rotor',
    lensNote: '85mm · f/2.0 · Mechanical',
    imageUrl: '/assets/shots/shot-07.jpg',
    gimbalClass: 'pan',
    suggestedPrompt:
      'Close-up horizontal gimbal slide along the black wire-spoked rear wheel, perforated brake rotor, matte exhaust pipe, and tan leather solo seat edge dusted with warm amber sunset light.',
  },
  {
    id: '08',
    index: 8,
    title: 'Sunset Silhouette',
    caption: 'At sunset, for a dramatic feel.',
    cameraMove: 'Slow pull-back against glowing amber ridge',
    lensNote: '50mm · f/2.8 · Backlit',
    imageUrl: '/assets/shots/shot-08.jpg',
    gimbalClass: 'pull',
    suggestedPrompt:
      'Slow dramatic gimbal pull-back framing the unmistakable Jawa bobber silhouette against a blazing burnt-orange sunset and deep teal clouds along a quiet mountain overlook.',
  },
  {
    id: '09',
    index: 9,
    title: 'Engine Close-Up',
    caption: 'Showing the raw mechanical beauty.',
    cameraMove: 'Vertical tilt along matte air-cooled cylinder fins',
    lensNote: '90mm Macro · f/2.0',
    imageUrl: '/assets/shots/shot-09.jpg',
    gimbalClass: 'tilt',
    suggestedPrompt:
      'Vertical macro gimbal tilt climbing the sculpted matte black air-cooled engine fins, crankcase fasteners, and wrapped exhaust header with rich metallic highlights and crisp shallow bokeh.',
  },
  {
    id: '10',
    index: 10,
    title: 'Open Road Action',
    caption: 'In motion, on the open road.',
    cameraMove: 'High-speed stabilized tracking shot on mountain curve',
    lensNote: '35mm · f/2.0 · Motion Blur',
    imageUrl: '/assets/shots/shot-10.jpg',
    gimbalClass: 'pan',
    suggestedPrompt:
      'High-speed stabilized gimbal tracking shot gliding alongside the matte black Jawa bobber rolling along a curving mountain road at golden hour, silky motion blur across the pine treeline and asphalt, no rider.',
  },
];

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'orbit',
    label: 'Gimbal Orbit',
    addition:
      'Continuous 180-degree stabilized gimbal orbit moving smoothly around the matte black frame with natural golden-hour lens flare.',
  },
  {
    id: 'macro-push',
    label: 'Tank-to-Engine Push',
    addition:
      'Slow macro push-in gliding from the gold pinstripe Jawa fuel tank badge down into the raw air-cooled cylinder fins.',
  },
  {
    id: 'low-track',
    label: 'Low Mountain Track',
    addition:
      'Low-slung asphalt tracking shot moving alongside the spoked wheels as the winding mountain road stretches into warm amber light.',
  },
  {
    id: 'silhouette',
    label: 'Golden Silhouette Reveal',
    addition:
      'Slow pull-back from a backlit sunset silhouette into warm orange rim light illuminating the tan leather solo seat and round LED headlamp.',
  },
];

export const CONTINUITY_SPECS = [
  {
    label: 'Paint & Chassis',
    detail: 'Satin matte black teardrop tank, fenders, forks, and exhaust',
  },
  {
    label: 'Tank Signature',
    detail: 'Gold pinstripe winged Jawa emblem centered on both tank flanks',
  },
  {
    label: 'Saddle & Trim',
    detail: 'Cantilevered tan leather solo bobber seat with exposed spring profile',
  },
  {
    label: 'Hardware & Optics',
    detail: 'Black wire-spoked wheels, raw air-cooled finned engine, round LED headlamp',
  },
];

export const CINEMATOGRAPHY_SPECS = [
  {
    label: 'Lighting & Grade',
    detail: 'Low golden-hour sun with warm orange highlights and deep teal shadows',
  },
  {
    label: 'Optics & Texture',
    detail: 'Shallow depth of field, organic 35mm film grain, ultra-realistic 4K clarity',
  },
  {
    label: 'Camera Grammar',
    detail: 'Weighted stabilized gimbal glides, macro tilts, and low-angle tracking',
  },
  {
    label: 'Scene Discipline',
    detail: 'Winding mountain asphalt, zero people, zero text overlays, zero watermarks',
  },
];
