import { ConvivaState, EventTheme, PlanId } from '../types';

export const COVER_PRESETS: Record<EventTheme, { label: string; url: string }[]> = {
  wedding: [
    {
      label: 'Jardim Clássico ao Entardecer',
      url: '/src/assets/images/cover_wedding_classic_1797297106420.jpg',
    },
    {
      label: 'Mesa Imperial com Velas',
      url: '/src/assets/images/hero_celebration_table_1797297106170.jpg',
    },
  ],
  kids: [
    {
      label: 'Piquenique Pastel no Jardim',
      url: '/src/assets/images/cover_kids_birthday_1797297106138.jpg',
    },
  ],
  party: [
    {
      label: 'Rooftop Noturno com Luzes',
      url: '/src/assets/images/cover_general_party_1797297106457.jpg',
    },
    {
      label: 'Jantar e Brinde sob Luzes',
      url: '/src/assets/images/hero_celebration_table_1797297106170.jpg',
    },
  ],
};

export interface PlanDefinition {
  id: PlanId;
  name: string;
  audience: string;
  priceLabel: string;
  priceValue: number;
  cadence: string;
  popular?: boolean;
  maxRsvps: number | null;
  defaultExpirationDays: 7 | 60 | 180;
  features: string[];
}

export const PLAN_DEFINITIONS: PlanDefinition[] = [
  {
    id: 'free',
    name: 'Plano Teste Grátis',
    audience: 'Para testar com amigos próximos',
    priceLabel: 'R$ 0',
    priceValue: 0,
    cadence: 'Pagamento único · Sem cartão',
    maxRsvps: 5,
    defaultExpirationDays: 7,
    features: [
      'Até 5 confirmações de presença (RSVP)',
      'Convite interativo com mapas e agenda (.ics)',
      '7 dias no ar para demonstração',
      'Link personalizado compartilhável',
    ],
  },
  {
    id: 'full',
    name: 'Plano Festa Completa',
    audience: 'Ideal para aniversários, chás e festas',
    priceLabel: 'R$ 79,90',
    priceValue: 79.9,
    cadence: 'Pagamento único por evento',
    popular: true,
    maxRsvps: null,
    defaultExpirationDays: 60,
    features: [
      'Convidados e confirmações ilimitadas',
      'Galeria colaborativa de fotos e vídeos (até 30s)',
      'Placa de QR Code pronta para impressão em PDF',
      '60 dias de hospedagem após a data da festa',
    ],
  },
  {
    id: 'vip',
    name: 'Plano VIP / Casamento',
    audience: 'Para casamentos e grandes celebrações',
    priceLabel: 'R$ 129,90',
    priceValue: 129.9,
    cadence: 'Pagamento único por evento',
    maxRsvps: null,
    defaultExpirationDays: 180,
    features: [
      'Tudo do Plano Festa Completa incluído',
      'Upload de mídia em alta definição sem limite',
      '180 dias (6 meses) de hospedagem após o evento',
      'Download completo do álbum em arquivo .ZIP',
    ],
  },
];

export const THEME_METADATA: Record<
  EventTheme,
  {
    label: string;
    subtitle: string;
    swatch: [string, string, string];
  }
> = {
  wedding: {
    label: 'Casamento Clássico',
    subtitle: 'Off-white, dourado envelhecido e serifada elegante',
    swatch: ['#FAF8F4', '#B45309', '#1C1917'],
  },
  kids: {
    label: 'Aniversário Infantil',
    subtitle: 'Azul céu, amarelo suave, coral e cantos amigáveis',
    swatch: ['#F0F9FF', '#0284C7', '#EA580C'],
  },
  party: {
    label: 'Festa & Churrasco',
    subtitle: 'Noite urbana, índigo profundo e esmeralda vibrante',
    swatch: ['#0F172A', '#10B981', '#8B5CF6'],
  },
};

function getFutureDateIso(daysAhead: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const INITIAL_STATE: ConvivaState = {
  activeEventId: 'evt-ana-pedro',
  events: [
    {
      id: 'evt-ana-pedro',
      isLocalDemo: true,
      slug: 'casamento-ana-pedro',
      theme: 'wedding',
      category: 'Casamento',
      title: 'Casamento Ana & Pedro',
      date: getFutureDateIso(24),
      time: '16:30',
      coverImage: '/src/assets/images/cover_wedding_classic_1797297106420.jpg',
      venueName: 'Villa Botânica Jardins',
      address: 'Av. das Acácias, 1420 — Jardim Europa, São Paulo - SP',
      welcomeMessage:
        'Depois de sete anos caminhando juntos, chegou o momento de celebrar o nosso sim ao ar livre, cercados pelas pessoas que mais amamos. Confirmem sua presença e registrem cada brinde no nosso álbum da festa.',
      dressCode: 'Passeio Completo · Cerimônia em gramado (sugerimos salto bloco)',
      maxCompanions: 4,
      albumEnabled: true,
      expirationDays: 60,
      planId: 'vip',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(),
    },
    {
      id: 'evt-theo-4-anos',
      isLocalDemo: true,
      slug: 'aniversario-theo-4-anos',
      theme: 'kids',
      category: 'Aniversário',
      title: '4 Anos do Theo no Jardim',
      date: getFutureDateIso(11),
      time: '14:00',
      coverImage: '/src/assets/images/cover_kids_birthday_1797297106138.jpg',
      venueName: 'Espaço Quintal Vivo',
      address: 'Rua Girassol, 385 — Vila Madalena, São Paulo - SP',
      welcomeMessage:
        'O Theo vai completar 4 anos com muita brincadeira no quintal, oficina de massinha e piquenique! Tragam roupa confortável para correr na grama.',
      dressCode: 'Casual confortável para brincar ao ar livre',
      maxCompanions: 5,
      albumEnabled: true,
      expirationDays: 30,
      planId: 'full',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    },
    {
      id: 'evt-rooftop-lucas',
      isLocalDemo: true,
      slug: 'trintou-do-lucas',
      theme: 'party',
      category: 'Confraternização',
      title: 'Trintou do Lucas no Terraço',
      date: getFutureDateIso(6),
      time: '20:00',
      coverImage: '/src/assets/images/cover_general_party_1797297106457.jpg',
      venueName: 'Terraço Mirante 360',
      address: 'Rua Augusta, 2190, Cobertura — Consolação, São Paulo - SP',
      welcomeMessage:
        'Trinta anos merecem boa música, drinks autorais e vista da cidade. Confirma teu nome na portaria por aqui e já sobe para o brinde!',
      dressCode: 'Esporte Fino Noturno',
      maxCompanions: 2,
      albumEnabled: true,
      expirationDays: 60,
      planId: 'full',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    },
  ],
  rsvps: [
    {
      id: 'rsvp-1',
      eventId: 'evt-ana-pedro',
      guestName: 'Mariana Costa e Silva',
      status: 'confirmed',
      adults: 2,
      children: 1,
      message: 'Não perderíamos por nada! Contando os dias para ver vocês no altar.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
      updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    },
    {
      id: 'rsvp-2',
      eventId: 'evt-ana-pedro',
      guestName: 'Rafael Mendes',
      status: 'confirmed',
      adults: 2,
      children: 0,
      message: 'Presença confirmadíssima, levarei a câmera para o álbum!',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
      updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    },
    {
      id: 'rsvp-3',
      eventId: 'evt-ana-pedro',
      guestName: 'Beatriz & Henrique Almeida',
      status: 'confirmed',
      adults: 2,
      children: 2,
      message: 'As crianças já escolheram a roupa. Vai ser inesquecível!',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    },
    {
      id: 'rsvp-4',
      eventId: 'evt-ana-pedro',
      guestName: 'Carlos Eduardo Nogueira',
      status: 'declined',
      adults: 1,
      children: 0,
      message: 'Estarei em congresso fora do país na data, mas mando toda energia boa!',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
      updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
    },
    {
      id: 'rsvp-5',
      eventId: 'evt-ana-pedro',
      guestName: 'Fernanda Vasconcelos',
      status: 'confirmed',
      adults: 1,
      children: 0,
      message: 'Aguardando a valsa!',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
      updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    },
    {
      id: 'rsvp-6',
      eventId: 'evt-theo-4-anos',
      guestName: 'Tia Camila e Enzo',
      status: 'confirmed',
      adults: 2,
      children: 1,
      message: 'Enzo já perguntou se vai ter pula-pula!',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
      updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
    },
    {
      id: 'rsvp-7',
      eventId: 'evt-theo-4-anos',
      guestName: 'Juliana Prado',
      status: 'confirmed',
      adults: 1,
      children: 2,
      message: 'Estaremos lá pontualmente às 14h!',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
      updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
    },
    {
      id: 'rsvp-8',
      eventId: 'evt-rooftop-lucas',
      guestName: 'Gabriel Torres',
      status: 'confirmed',
      adults: 2,
      children: 0,
      message: 'Chegando às 20h em ponto pro brinde!',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
      updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
    },
  ],
  media: [
    {
      id: 'media-1',
      eventId: 'evt-ana-pedro',
      authorName: 'Mariana Costa',
      type: 'image',
      url: '/src/assets/images/album_wedding_toast_1797297106386.jpg',
      caption: 'Brinde dos padrinhos no ensaio do jantar!',
      likes: 18,
      likedByMe: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
    },
    {
      id: 'media-2',
      eventId: 'evt-ana-pedro',
      authorName: 'Rafael Mendes',
      type: 'image',
      url: '/src/assets/images/album_wedding_dance_1797297106930.jpg',
      caption: 'A pista aberta mais bonita de todas.',
      likes: 24,
      likedByMe: true,
      createdAt: new Date(Date.now() - 1000 * 60 * 32).toISOString(),
    },
    {
      id: 'media-3',
      eventId: 'evt-ana-pedro',
      authorName: 'Beatriz Almeida',
      type: 'image',
      url: '/src/assets/images/hero_celebration_table_1797297106170.jpg',
      caption: 'Nossa mesa pronta esperando os noivos!',
      likes: 11,
      likedByMe: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
    },
    {
      id: 'media-4',
      eventId: 'evt-theo-4-anos',
      authorName: 'Tia Camila',
      type: 'image',
      url: '/src/assets/images/cover_kids_birthday_1797297106138.jpg',
      caption: 'Mesa do bolo ficou um charme só!',
      likes: 9,
      likedByMe: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
    },
    {
      id: 'media-5',
      eventId: 'evt-rooftop-lucas',
      authorName: 'Gabriel Torres',
      type: 'image',
      url: '/src/assets/images/cover_general_party_1797297106457.jpg',
      caption: 'Primeiro brinde dos 30 anos!',
      likes: 14,
      likedByMe: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
    },
  ],
};
