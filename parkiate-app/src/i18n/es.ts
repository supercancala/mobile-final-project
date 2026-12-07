import { ReservationStatus, ReservationSyncStatus, VenueCategory } from '../models';

/** Every user-facing string lives here — natural Spanish for drivers in Managua. */
export const es = {
  appName: 'Parkiate',
  tagline: 'Encuentra tu espacio en Managua',
  common: {
    close: 'Cerrar',
    back: 'Volver',
    retry: 'Intentar de nuevo',
    accept: 'Entendido',
    cancel: 'Cancelar',
    keep: 'Mantener',
    ok: 'Aceptar',
    openMenu: 'Abrir menú',
    km: 'km',
  },
  strip: {
    offline: 'Sin conexión',
    syncing: (n: number) =>
      `Sincronizando ${n} ${n === 1 ? 'reserva' : 'reservas'}...`,
  },
  tabs: {
    explore: 'Explorar',
    map: 'Mapa',
    reservations: 'Mis Reservas',
  },
  auth: {
    signIn: 'Iniciar Sesión',
    signUp: 'Crear Cuenta',
    subtitleSignIn: 'Bienvenido de vuelta',
    subtitleSignUp: 'Crea tu cuenta de conductor',
    name: 'Nombre completo',
    email: 'Correo electrónico',
    password: 'Contraseña',
    passwordHint: 'Mínimo 6 caracteres',
    acceptPrefix: 'Acepto los ',
    termsLink: 'Términos y Condiciones',
    submitSignIn: 'Entrar',
    submitSignUp: 'Crear mi cuenta',
    offlineNote: 'Sin conexión · Puedes entrar si ya iniciaste sesión en este teléfono',
  },
  terms: {
    title: 'Términos y Condiciones',
    updated: 'Resumen de los puntos más importantes',
    sections: [
      {
        title: 'Parkiate es una plataforma intermediaria',
        body: 'Parkiate conecta a conductores con parqueos de Managua para reservar un espacio. No somos dueños, administradores ni operadores de los parqueos.',
      },
      {
        title: 'No somos depositarios de tu vehículo',
        body: 'Parkiate no recibe, guarda ni custodia vehículos. Tu reserva es un derecho de acceso al espacio, no un contrato de depósito. Daños, robos o pérdidas dentro del parqueo son responsabilidad del establecimiento según sus propias políticas.',
      },
      {
        title: 'Reservas y tarifas',
        body: 'Las tarifas y la disponibilidad las define cada parqueo y pueden cambiar. Presenta tu pase QR al llegar. Puedes cancelar desde la app; si no tienes conexión, tu cambio se guarda y se envía cuando vuelvas a conectarte.',
      },
      {
        title: 'Tus datos',
        body: 'Guardamos tu nombre, correo y placa para darte el servicio. La placa y tu pase se cifran en tu teléfono con el almacén seguro del dispositivo. No vendemos tus datos personales.',
      },
      {
        title: 'Uso responsable',
        body: 'Cuida tu contraseña, no compartas tu pase y no intentes acceder a cuentas o datos de otras personas.',
      },
    ],
  },
  explore: {
    greetingMorning: 'Buenos días',
    greetingAfternoon: 'Buenas tardes',
    greetingEvening: 'Buenas noches',
    driver: 'conductor',
    searchPlaceholder: 'Busca un parqueo, centro comercial o zona',
    searchLabel: 'Buscar parqueos',
    filterAll: 'Todos',
    filterAvailable: 'Disponibles',
    filterNearest: 'Más Cercanos',
    categoryMall: 'Centros comerciales',
    categoryEvent: 'Eventos',
    categoryUniversity: 'Universidades',
    loading: 'Buscando parqueos cerca de ti...',
    empty: 'No encontramos parqueos con esos filtros.',
    cachedFallback: 'Mostrando parqueos guardados en tu dispositivo',
    from: 'Desde',
    perHour: '/hr',
    flatRate: 'tarifa única',
    spotsAvailable: (n: number) => `${n} ${n === 1 ? 'espacio' : 'espacios'}`,
    full: 'Sin espacios',
    noPrice: 'Sin tarifa',
    distanceUnknown: '-- km',
  },
  map: {
    title: 'Mapa interactivo',
    subtitle: 'Toca un precio para ver el parqueo',
    offlinePill: 'Sin conexión · Ubicaciones guardadas',
    closeSummary: 'Cerrar resumen',
    cta: 'Ver Zonas y Reservar',
    spotsLive: (n: number) => `${n} ${n === 1 ? 'espacio libre' : 'espacios libres'}`,
  },
  venue: {
    screenTitle: 'Detalle y Reserva',
    zones: 'Elige tu zona',
    covered: 'Techado',
    duration: 'Duración',
    hoursUnit: (n: number) => `${n} ${n === 1 ? 'hora' : 'horas'}`,
    flatNote: 'Tarifa única del evento',
    plate: 'Placa del vehículo',
    platePlaceholder: 'Placa del vehículo (ej. M 245-890)',
    when: 'Fecha y hora de llegada',
    startsAt: 'Inicio',
    endsAt: 'Fin',
    today: 'Hoy',
    tomorrow: 'Mañana',
    earlier: '15 minutos antes',
    later: '15 minutos después',
    summary: 'Resumen de tu reserva',
    zone: 'Zona',
    rate: 'Tarifa',
    total: 'Total',
    confirm: 'Confirmar Reserva',
    loading: 'Cargando zonas del parqueo...',
    decrease: 'Quitar una hora',
    increase: 'Agregar una hora',
    confirmedTitle: '¡Reserva confirmada!',
    confirmedBody: 'Tu pase digital ya está listo.',
    savedOfflineTitle: 'Reserva guardada',
    savedOfflineBody:
      'Quedó guardada en tu teléfono y se enviará automáticamente cuando recuperes la conexión.',
    viewPass: 'Ver mi pase',
  },
  plates: {
    pick: 'Elegir una placa guardada',
    save: 'Guardar esta placa para próximas reservas',
    removeTitle: '¿Eliminar esta placa?',
    removeBody: 'Ya no aparecerá en tus placas guardadas.',
    removeConfirm: 'Eliminar',
    removeLabel: 'Eliminar placa',
  },
  reservations: {
    title: 'Mis Reservas',
    subtitle: 'Tus pases de parqueo',
    active: 'Activas',
    history: 'Historial',
    loading: 'Cargando tus reservas...',
    emptyActive: 'Aún no tienes reservas activas.',
    emptyHistory: 'Todavía no hay reservas pasadas o canceladas.',
    queued: (n: number) =>
      `${n} ${n === 1 ? 'cambio pendiente' : 'cambios pendientes'} de enviar`,
    plate: 'Placa',
    cancel: 'Cancelar reserva',
    cancelTitle: '¿Cancelar esta reserva?',
    cancelBody: 'Liberaremos tu espacio. Esta acción no se puede deshacer.',
    cancelConfirm: 'Sí, cancelar',
    cancelFailed: 'No pudimos cancelar la reserva ahora. Inténtalo de nuevo.',
    openPass: 'Ver pase QR',
  },
  pass: {
    title: 'Pase Digital',
    loading: 'Abriendo tu pase de forma segura...',
    notFound: 'No encontramos este pase en tu teléfono.',
    backToExplore: 'Volver a Explorar',
    scanHint: 'Muestra este código al entrar',
    plate: 'Placa',
    duration: 'Duración',
    total: 'Total',
    status: 'Estado',
    sync: 'Sincronización',
    start: 'Inicio',
    security: 'Pase y placa cifrados en tu teléfono con Keystore',
    cancel: 'Cancelar reserva',
  },
  menu: {
    title: 'Menú',
    profile: 'Perfil del conductor',
    unknown: 'Sin datos',
    network: 'Red y sincronización',
    simulateOffline: 'Simular Caída de Red (Modo Offline)',
    simulateHint: 'Prueba cómo funciona Parkiate sin internet',
    linkStatus: 'Conexión',
    linkOnline: 'En línea',
    linkOffline: 'Sin conexión',
    queue: 'Cola pendiente',
    syncNow: 'Sincronizar Ahora',
    syncing: 'Sincronizando...',
    security: 'Inspector de Seguridad',
    securitySubtitle: 'SQLite cifrado vs. datos descifrados',
    keystore: 'Keystore disponible',
    jwt: 'Sesión (JWT) guardada',
    aesKey: 'Llave AES',
    cipher: 'Cifrado',
    yes: 'Sí',
    no: 'No',
    rawDb: 'SQLite cifrado',
    decrypted: 'Datos descifrados',
    plateDb: 'Placa',
    qrDb: 'QR',
    auditLoading: 'Cargando inspector de seguridad...',
    noRecords: 'Aún no hay reservas para inspeccionar.',
    logout: 'Cerrar Sesión',
  },
  status: {
    reservation: {
      ACTIVE: 'Activa',
      CANCELLED: 'Cancelada',
      PAST: 'Finalizada',
    } as Record<ReservationStatus, string>,
    sync: {
      SYNCED: 'Sincronizada',
      PENDING: 'Pendiente de envío',
    } as Record<ReservationSyncStatus, string>,
    category: {
      ALL: 'Todos',
      MALL: 'Centro comercial',
      EVENT: 'Evento',
      UNIVERSITY: 'Universidad',
    } as Record<VenueCategory, string>,
  },
  loadingSession: 'Verificando tu sesión de forma segura...',
  errors: {
    generic: 'Algo salió mal. Inténtalo de nuevo en un momento.',
  },
};

const MONTHS = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
];

export function formatCordobas(amount: number): string {
  const value = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return `C$${value}`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const hours24 = date.getHours();
  const suffix = hours24 >= 12 ? 'p. m.' : 'a. m.';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${date.getDate()} ${MONTHS[date.getMonth()]}, ${hours12}:${minutes} ${suffix}`;
}

const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

export function formatTime(date: Date): string {
  const hours24 = date.getHours();
  const suffix = hours24 >= 12 ? 'p. m.' : 'a. m.';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(date.getMinutes()).padStart(2, '0')} ${suffix}`;
}

export function formatWeekday(date: Date): string {
  return WEEKDAYS[date.getDay()];
}

export function formatDayMonth(date: Date): string {
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export function getGreeting(hour: number): string {
  if (hour < 12) return es.explore.greetingMorning;
  if (hour < 19) return es.explore.greetingAfternoon;
  return es.explore.greetingEvening;
}

const EXACT_MESSAGES: Record<string, string> = {
  'Unable to verify local session.':
    'No pudimos verificar tu sesión en este teléfono. Inicia sesión de nuevo.',
  'Invalid venue identifier.':
    'No encontramos ese parqueo. Vuelve a Explorar e inténtalo de nuevo.',
  'Parking venue not found.':
    'No encontramos ese parqueo. Vuelve a Explorar e inténtalo de nuevo.',
  'Unable to load venue details.':
    'No pudimos cargar este parqueo ahora. Inténtalo de nuevo en un momento.',
  'Unable to load parking venues.':
    'No pudimos cargar los parqueos. Desliza hacia abajo para intentarlo de nuevo.',
  'Unable to load reservations.':
    'No pudimos cargar tus reservas. Desliza hacia abajo para intentarlo de nuevo.',
  'Invalid reservation pass identifier.': 'No encontramos este pase en tu teléfono.',
  'Reservation pass not found on device.': 'No encontramos este pase en tu teléfono.',
  'Unable to decrypt reservation pass.':
    'No pudimos abrir tu pase. Inténtalo de nuevo en un momento.',
  'Please select an available parking zone.':
    'Elige una zona de parqueo disponible para continuar.',
  'No spots available in the selected zone.':
    'Esta zona está llena. Elige otra zona para continuar.',
  'Unable to confirm booking.':
    'No pudimos confirmar tu reserva. Inténtalo de nuevo.',
  'You must accept the Terms and Conditions to create an account.':
    'Debes aceptar los Términos y Condiciones para crear tu cuenta.',
  'Please enter a valid email address.': 'Ingresa un correo electrónico válido.',
  'Password must be at least 6 characters.':
    'La contraseña debe tener al menos 6 caracteres.',
  'Email and password are required.': 'Ingresa tu correo y contraseña para continuar.',
  'Invalid email or password.':
    'Revisa tu correo y contraseña e inténtalo de nuevo',
  'An account with this email already exists.':
    'Ya existe una cuenta con este correo. Prueba iniciando sesión.',
};

const PATTERN_MESSAGES: [RegExp, string][] = [
  [/start time/i, 'Elige una hora de llegada que no haya pasado.'],
  [/license plate|nicaraguan plate/i, 'Ingresa un número de placa válido para continuar'],
  [
    /offline login/i,
    'Para entrar sin conexión necesitas haber iniciado sesión antes en este teléfono.',
  ],
  [
    /unable to reach|network|fetch|timeout|abort/i,
    'No pudimos conectarnos con Parkiate. Revisa tu conexión e inténtalo de nuevo.',
  ],
  [/signup failed/i, 'No pudimos crear tu cuenta. Inténtalo de nuevo.'],
];

/**
 * Converts any technical/English message coming from a ViewModel or
 * repository into friendly Spanish. Unknown messages never leak to the UI.
 */
export function translateMessage(message: string | null | undefined): string {
  if (!message) return es.errors.generic;
  const exact = EXACT_MESSAGES[message];
  if (exact) return exact;
  for (const [pattern, text] of PATTERN_MESSAGES) {
    if (pattern.test(message)) return text;
  }
  return es.errors.generic;
}
