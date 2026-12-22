'use strict';

// Всеки ред: [български, english, deutsch, español]
const LANGS = ['bg', 'en', 'de', 'es'];
const TEXTS = {
  title: ['Smart Pagio – печат от телефона', 'Smart Pagio – print from your phone', 'Smart Pagio – vom Handy drucken', 'Smart Pagio – imprime desde el móvil'],
  brand: ['Smart Pagio', 'Smart Pagio', 'Smart Pagio', 'Smart Pagio'],
  tagline: ['Печат от телефона за секунди', 'Print from your phone in seconds', 'In Sekunden vom Handy drucken', 'Imprime desde el móvil en segundos'],
  language: ['Език', 'Language', 'Sprache', 'Idioma'],
  install: ['Инсталирай', 'Install', 'Installieren', 'Instalar'],
  iosHint: ['За инсталиране на iPhone: бутон „Споделяне“ → „Към началния екран“.', 'To install on iPhone: tap Share → Add to Home Screen.', 'Auf dem iPhone installieren: Teilen → Zum Home-Bildschirm.', 'Para instalar en iPhone: Compartir → Añadir a pantalla de inicio.'],
  photos: ['Снимки', 'Photos', 'Fotos', 'Fotos'],
  passport: ['Паспортни', 'ID photos', 'Passfotos', 'Carné'],
  scan: ['Скан', 'Scan', 'Scannen', 'Escanear'],
  text: ['Текст', 'Text', 'Text', 'Texto'],
  pickPhotos: ['Избери снимки', 'Choose photos', 'Fotos auswählen', 'Elegir fotos'],
  perPage: ['На лист', 'Per page', 'Pro Blatt', 'Por hoja'],
  format: ['Формат', 'Size', 'Format', 'Formato'],
  formatAuto: ['По брой на лист', 'By number per page', 'Nach Anzahl pro Blatt', 'Por cantidad en la hoja'],
  formatHint: ['Печатай в мащаб 100% и провери с линийка. Принтерът може да добави поле и да намали снимката.', 'Print at 100% scale and check with a ruler. The printer may add a margin and shrink the photo.', 'Mit 100 % Skalierung drucken und nachmessen. Der Drucker kann einen Rand hinzufügen und das Foto verkleinern.', 'Imprime al 100 % y compruébalo con una regla. La impresora puede añadir margen y reducir la foto.'],
  fit: ['Пасване', 'Fit', 'Anpassung', 'Ajuste'],
  contain: ['Цялата снимка', 'Whole photo', 'Ganzes Foto', 'Foto completa'],
  cover: ['Запълни (изрязва)', 'Fill (crops)', 'Füllen (schneidet zu)', 'Rellenar (recorta)'],
  copies: ['Копия от всяка', 'Copies of each', 'Kopien je Foto', 'Copias de cada una'],
  pickFace: ['Избери или снимай лице', 'Choose or take a face photo', 'Porträt wählen oder aufnehmen', 'Elegir o hacer foto de la cara'],
  paper: ['Хартия', 'Paper', 'Papier', 'Papel'],
  photoPaper: ['Фотохартия 10×15', 'Photo paper 10×15', 'Fotopapier 10×15', 'Papel foto 10×15'],
  count: ['Брой', 'Quantity', 'Anzahl', 'Cantidad'],
  zoom: ['Увеличение', 'Zoom', 'Zoom', 'Zoom'],
  panX: ['Наляво / надясно', 'Left / right', 'Links / rechts', 'Izquierda / derecha'],
  panY: ['Нагоре / надолу', 'Up / down', 'Hoch / runter', 'Arriba / abajo'],
  passHint: ['Размер 35×45 мм. Печатай в мащаб 100% и провери с линийка. Изискванията за фон и поза се проверяват от теб.', 'Size 35×45 mm. Print at 100% scale and check with a ruler. Check the background and pose rules yourself.', 'Format 35×45 mm. Mit 100 % Skalierung drucken und nachmessen. Vorgaben zu Hintergrund und Pose selbst prüfen.', 'Tamaño 35×45 mm. Imprime al 100 % y compruébalo con una regla. Revisa tú los requisitos de fondo y postura.'],
  takeDoc: ['Снимай документ', 'Photograph a document', 'Dokument fotografieren', 'Fotografiar documento'],
  fromGallery: ['Добави от галерията', 'Add from gallery', 'Aus der Galerie hinzufügen', 'Añadir de la galería'],
  filter: ['Обработка', 'Processing', 'Bearbeitung', 'Procesado'],
  filterDoc: ['Чист документ (сиво)', 'Clean document (grey)', 'Sauberes Dokument (grau)', 'Documento limpio (gris)'],
  filterColor: ['Оригинал', 'Original', 'Original', 'Original'],
  rotate: ['Завърти последната', 'Rotate last', 'Letzte drehen', 'Girar la última'],
  pickText: ['Качи готов файл (TXT или Word)', 'Open a ready file (TXT or Word)', 'Fertige Datei öffnen (TXT oder Word)', 'Abrir un archivo (TXT o Word)'],
  textFileHint: ['Текстът от файла се появява долу и може да се редактира. От Word се взима само текстът, без снимки и оформление.', 'The file’s text appears below and can be edited. From Word only the text is taken, without pictures or formatting.', 'Der Text der Datei erscheint unten und kann bearbeitet werden. Aus Word wird nur der Text übernommen, ohne Bilder und Formatierung.', 'El texto del archivo aparece abajo y se puede editar. De Word solo se toma el texto, sin imágenes ni formato.'],
  textPh: ['Напиши или постави текст тук', 'Type or paste text here', 'Text hier eingeben oder einfügen', 'Escribe o pega el texto aquí'],
  fontSize: ['Големина на буквите', 'Font size', 'Schriftgröße', 'Tamaño de letra'],
  print: ['Печат', 'Print', 'Drucken', 'Imprimir'],
  helpAndroid: ['Принтерът се избира горе в прозореца за печат. Ако го няма: телефонът и принтерът да са в една Wi-Fi мрежа и услугата за печат да е включена (обикновено Настройки → Свързани устройства → Печат).', 'Pick the printer at the top of the print window. Not listed? Put phone and printer on the same Wi-Fi and turn on the print service (usually Settings → Connected devices → Printing).', 'Den Drucker oben im Druckfenster wählen. Nicht dabei? Handy und Drucker müssen im selben WLAN sein und der Druckdienst aktiv (meist Einstellungen → Verbundene Geräte → Drucken).', 'Elige la impresora arriba en la ventana de impresión. ¿No aparece? Móvil e impresora en la misma Wi-Fi y servicio de impresión activado (normalmente Ajustes → Dispositivos conectados → Impresión).'],
  helpIos: ['В прозореца за печат натисни „Принтер“. Ако го няма: iPhone и принтерът да са в една Wi-Fi мрежа, а принтерът да поддържа AirPrint.', 'In the print window tap Printer. Not listed? Put iPhone and printer on the same Wi-Fi; the printer must support AirPrint.', 'Im Druckfenster auf Drucker tippen. Nicht dabei? iPhone und Drucker müssen im selben WLAN sein, und der Drucker muss AirPrint unterstützen.', 'En la ventana de impresión toca Impresora. ¿No aparece? iPhone e impresora en la misma Wi-Fi; la impresora debe admitir AirPrint.'],
  helpOther: ['Принтерът се избира в прозореца за печат. Ако го няма, провери дали е включен и в същата мрежа.', 'Pick the printer in the print window. Not listed? Check that it is on and on the same network.', 'Den Drucker im Druckfenster wählen. Nicht dabei? Prüfen, ob er eingeschaltet und im selben Netzwerk ist.', 'Elige la impresora en la ventana de impresión. ¿No aparece? Comprueba que esté encendida y en la misma red.'],
  clear: ['Изчисти', 'Clear', 'Leeren', 'Borrar'],
  preview: ['Преглед', 'Preview', 'Vorschau', 'Vista previa'],
  loading: ['Зареждане…', 'Loading…', 'Wird geladen…', 'Cargando…'],
  failed: ['Неотворени файлове: {n}', 'Files that could not be opened: {n}', 'Nicht geöffnete Dateien: {n}', 'Archivos que no se pudieron abrir: {n}'],
  sheets: ['Листове: {n}', 'Sheets: {n}', 'Blätter: {n}', 'Hojas: {n}'],
  tooLong: ['Текстът е много дълъг: показани са първите 50 страници.', 'The text is very long: only the first 50 pages are shown.', 'Der Text ist sehr lang: nur die ersten 50 Seiten werden angezeigt.', 'El texto es muy largo: solo se muestran las primeras 50 páginas.']
};

let lang = 'en';

const t = (key, n) => TEXTS[key][LANGS.indexOf(lang)].replace('{n}', n);

function setLanguage(code) {
  lang = LANGS.includes(code) ? code : 'en';
  document.documentElement.lang = lang;
  document.title = t('title');
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  for (const node of document.querySelectorAll('[data-i18n-placeholder]')) node.placeholder = t(node.dataset.i18nPlaceholder);
  for (const node of document.querySelectorAll('[data-i18n-label]')) node.setAttribute('aria-label', t(node.dataset.i18nLabel));
}

// Запазеният избор, иначе езикът на телефона, иначе английски.
function initialLanguage() {
  try {
    const saved = localStorage.getItem('lang');
    if (LANGS.includes(saved)) return saved;
  } catch { /* паметта може да е забранена */ }
  const preferred = (navigator.languages || [navigator.language]).map(l => l.slice(0, 2).toLowerCase());
  return preferred.find(l => LANGS.includes(l)) || 'en';
}
