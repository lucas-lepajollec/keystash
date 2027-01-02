export type Locale = 'en' | 'fr' | 'es' | 'de';

export const LOCALES: Locale[] = ['en', 'fr', 'es', 'de'];

export interface Translations {
  appName: string;

  /* Search */
  searchPlaceholder: string;
  searchLabel: string;
  clearSearch: string;

  /* Categories */
  allCategories: string;
  categoriesLabel: string;
  revealAll: string;
  hideAll: string;

  /* Header actions */
  newSecret: string;
  lockVault: string;
  themeToggle: string;
  language: string;

  /* List */
  copy: string;
  copied: string;
  copyAria: string;
  actions: string;
  edit: string;
  delete: string;
  emptyTitle: string;
  emptySubtitle: string;
  addSecret: string;
  noResultsTitle: string;
  noResultsSubtitle: string;
  resultsCount: string;

  /* Create / edit sheet */
  modalNewTitle: string;
  modalEditTitle: string;
  closeSheet: string;
  fieldTitle: string;
  fieldNamePlaceholder: string;
  fieldSecret: string;
  fieldSecretPlaceholder: string;
  fieldSecretKeepHint: string;
  fieldCategory: string;
  fieldCategoryPlaceholder: string;
  fieldTags: string;
  fieldTagsPlaceholder: string;
  fieldNotes: string;
  fieldNotesPlaceholder: string;
  generateToken: string;
  save: string;
  saving: string;
  cancel: string;

  /* Delete confirmation */
  confirmDeleteTitle: string;
  confirmDeleteMessage: string;

  /* Setup */
  setupTitle: string;
  setupSubtitle: string;
  setupButton: string;
  masterPasswordLabel: string;
  confirmPasswordLabel: string;
  masterPasswordPlaceholder: string;

  /* Login */
  loginTitle: string;
  loginSubtitle: string;
  loginButton: string;

  /* Errors */
  fieldRequired: string;
  passwordMismatch: string;
  passwordTooShort: string;
  invalidPassword: string;
  rateLimited: string;
  connectionError: string;
  setupFailed: string;
  saveFailed: string;

  /* Settings */
  revealAria: string;
  hideAria: string;
  unreadable: string;
  lastUpdate: string;
  deleteFailed: string;
  showPassword: string;
  hidePassword: string;
  settings: string;
  settingsAppearance: string;
  theme: string;
  themeSystem: string;
  themeLight: string;
  themeDark: string;
  settingsSecurity: string;
  autoLock: string;
  autoLockHint: string;
  never: string;
  revealFor: string;
  revealForHint: string;
  sessionDuration: string;
  sessionDurationHint: string;
  changePassword: string;
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
  changePasswordHint: string;
  passwordChanged: string;
  otherDevices: string;
  signOutOthers: string;
  settingsFailed: string;
}

export const translations: Record<Locale, Translations> = {
  en: {
    appName: 'KeyStash',

    searchPlaceholder: 'Search secrets, categories, tags or notes',
    searchLabel: 'Search secrets',
    clearSearch: 'Clear search',

    allCategories: 'All',
    revealAll: 'Reveal all',
    hideAll: 'Hide all',
    categoriesLabel: 'Filter by category',

    newSecret: 'New secret',
    lockVault: 'Lock vault',
    themeToggle: 'Toggle theme',
    language: 'Language',

    copy: 'Copy',
    copied: 'Copied',
    copyAria: 'Copy {name}',
    actions: 'Actions',
    edit: 'Edit',
    delete: 'Delete',
    emptyTitle: 'Your vault is empty',
    emptySubtitle: 'Store your first API key or token to get started.',
    addSecret: 'Add secret',
    noResultsTitle: 'No matching secrets',
    noResultsSubtitle: 'No entry matches your search or the selected category.',
    resultsCount: '{count} secrets shown',

    modalNewTitle: 'New secret',
    modalEditTitle: 'Edit secret',
    closeSheet: 'Close',
    fieldTitle: 'Name',
    fieldNamePlaceholder: 'Anthropic, GitHub, OpenAI…',
    fieldSecret: 'Secret value',
    fieldSecretPlaceholder: 'Paste the token here',
    fieldSecretKeepHint: 'Leave empty to keep the current value',
    fieldCategory: 'Category',
    fieldCategoryPlaceholder: 'AI',
    fieldTags: 'Tags',
    fieldTagsPlaceholder: 'production, api, personal',
    fieldNotes: 'Notes',
    fieldNotesPlaceholder: 'Expires 2027, read-only scope',
    generateToken: 'Generate',
    save: 'Save',
    saving: 'Saving',
    cancel: 'Cancel',

    confirmDeleteTitle: 'Delete secret',
    confirmDeleteMessage: 'This permanently removes the encrypted entry. This cannot be undone.',

    setupTitle: 'Set up your vault',
    setupSubtitle: 'Choose a master password to protect your secrets.',
    setupButton: 'Create vault',
    masterPasswordLabel: 'Master password',
    confirmPasswordLabel: 'Confirm master password',
    masterPasswordPlaceholder: 'At least 12 characters',

    loginTitle: 'Vault locked',
    loginSubtitle: 'Enter your master password to continue.',
    loginButton: 'Unlock',

    fieldRequired: 'This field is required.',
    passwordMismatch: 'Passwords do not match.',
    passwordTooShort: 'The master password must be at least 12 characters.',
    invalidPassword: 'Incorrect master password.',
    rateLimited: 'Too many failed attempts. Try again in 15 minutes.',
    connectionError: 'Connection error.',
    setupFailed: 'Could not create the vault.',
    saveFailed: 'Could not save the secret.',

    revealAria: 'Reveal the value of {name}',
    hideAria: 'Hide the value of {name}',
    unreadable: 'Cannot be decrypted',
    lastUpdate: 'Updated {when}',
    deleteFailed: 'Could not delete the secret.',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    settings: 'Settings',
    settingsAppearance: 'Appearance',
    theme: 'Theme',
    themeSystem: 'System',
    themeLight: 'Light',
    themeDark: 'Dark',
    settingsSecurity: 'Security',
    autoLock: 'Auto-lock',
    autoLockHint: 'After this long without activity',
    never: 'Never',
    revealFor: 'Revealed values',
    revealForHint: 'Hidden after this delay',
    sessionDuration: 'Stay signed in',
    sessionDurationHint: 'Then the password is asked again',
    changePassword: 'Change password',
    currentPassword: 'Current password',
    newPassword: 'New password',
    confirmNewPassword: 'Confirm new password',
    changePasswordHint: 'Your other devices will be signed out.',
    passwordChanged: 'Password changed.',
    otherDevices: 'Other signed-in devices',
    signOutOthers: 'Sign out',
    settingsFailed: 'Could not save the settings.',
  },

  fr: {
    appName: 'KeyStash',

    searchPlaceholder: 'Rechercher un secret, une catégorie, un tag',
    searchLabel: 'Rechercher un secret',
    clearSearch: 'Effacer la recherche',

    allCategories: 'Tous',
    revealAll: 'Tout afficher',
    hideAll: 'Tout masquer',
    categoriesLabel: 'Filtrer par catégorie',

    newSecret: 'Nouveau secret',
    lockVault: 'Verrouiller',
    themeToggle: 'Changer de thème',
    language: 'Langue',

    copy: 'Copier',
    copied: 'Copié',
    copyAria: 'Copier {name}',
    actions: 'Actions',
    edit: 'Modifier',
    delete: 'Supprimer',
    emptyTitle: 'Votre coffre est vide',
    emptySubtitle: 'Enregistrez votre première clé API pour commencer.',
    addSecret: 'Ajouter un secret',
    noResultsTitle: 'Aucun secret correspondant',
    noResultsSubtitle: 'Aucune entrée ne correspond à votre recherche ou à la catégorie choisie.',
    resultsCount: '{count} secrets affichés',

    modalNewTitle: 'Nouveau secret',
    modalEditTitle: 'Modifier le secret',
    closeSheet: 'Fermer',
    fieldTitle: 'Nom',
    fieldNamePlaceholder: 'Anthropic, GitHub, OpenAI…',
    fieldSecret: 'Valeur du secret',
    fieldSecretPlaceholder: 'Collez le token ici',
    fieldSecretKeepHint: 'Laissez vide pour conserver la valeur actuelle',
    fieldCategory: 'Catégorie',
    fieldCategoryPlaceholder: 'IA',
    fieldTags: 'Tags',
    fieldTagsPlaceholder: 'production, api, personnel',
    fieldNotes: 'Notes',
    fieldNotesPlaceholder: 'Expire en 2027, lecture seule',
    generateToken: 'Générer',
    save: 'Enregistrer',
    saving: 'Enregistrement',
    cancel: 'Annuler',

    confirmDeleteTitle: 'Supprimer le secret',
    confirmDeleteMessage: 'Cette entrée chiffrée est définitivement supprimée. Action irréversible.',

    setupTitle: 'Configurer le coffre',
    setupSubtitle: 'Choisissez un mot de passe maître pour protéger vos secrets.',
    setupButton: 'Créer le coffre',
    masterPasswordLabel: 'Mot de passe maître',
    confirmPasswordLabel: 'Confirmer le mot de passe maître',
    masterPasswordPlaceholder: '12 caractères minimum',

    loginTitle: 'Coffre verrouillé',
    loginSubtitle: 'Saisissez votre mot de passe maître pour continuer.',
    loginButton: 'Déverrouiller',

    fieldRequired: 'Ce champ est obligatoire.',
    passwordMismatch: 'Les mots de passe ne correspondent pas.',
    passwordTooShort: 'Le mot de passe maître doit comporter au moins 12 caractères.',
    invalidPassword: 'Mot de passe maître incorrect.',
    rateLimited: 'Trop de tentatives échouées. Réessayez dans 15 minutes.',
    connectionError: 'Erreur de connexion.',
    setupFailed: 'Impossible de créer le coffre.',
    saveFailed: 'Impossible d’enregistrer le secret.',

    revealAria: 'Afficher la valeur de {name}',
    hideAria: 'Masquer la valeur de {name}',
    unreadable: 'Déchiffrement impossible',
    lastUpdate: 'Modifié {when}',
    deleteFailed: 'Impossible de supprimer le secret.',
    showPassword: 'Afficher le mot de passe',
    hidePassword: 'Masquer le mot de passe',
    settings: 'Réglages',
    settingsAppearance: 'Apparence',
    theme: 'Thème',
    themeSystem: 'Système',
    themeLight: 'Clair',
    themeDark: 'Sombre',
    settingsSecurity: 'Sécurité',
    autoLock: 'Verrouillage automatique',
    autoLockHint: 'Après ce temps sans activité',
    never: 'Jamais',
    revealFor: 'Valeurs affichées',
    revealForHint: 'Masquées après ce délai',
    sessionDuration: 'Rester connecté',
    sessionDurationHint: 'Puis le mot de passe est redemandé',
    changePassword: 'Changer le mot de passe',
    currentPassword: 'Mot de passe actuel',
    newPassword: 'Nouveau mot de passe',
    confirmNewPassword: 'Confirmer le nouveau mot de passe',
    changePasswordHint: 'Vos autres appareils seront déconnectés.',
    passwordChanged: 'Mot de passe changé.',
    otherDevices: 'Autres appareils connectés',
    signOutOthers: 'Déconnecter',
    settingsFailed: 'Impossible d’enregistrer les réglages.',
  },

  es: {
    appName: 'KeyStash',

    searchPlaceholder: 'Buscar un secreto, categoría o etiqueta',
    searchLabel: 'Buscar un secreto',
    clearSearch: 'Borrar la búsqueda',

    allCategories: 'Todos',
    revealAll: 'Mostrar todo',
    hideAll: 'Ocultar todo',
    categoriesLabel: 'Filtrar por categoría',

    newSecret: 'Nuevo secreto',
    lockVault: 'Bloquear',
    themeToggle: 'Cambiar tema',
    language: 'Idioma',

    copy: 'Copiar',
    copied: 'Copiado',
    copyAria: 'Copiar {name}',
    actions: 'Acciones',
    edit: 'Editar',
    delete: 'Eliminar',
    emptyTitle: 'Su cofre está vacío',
    emptySubtitle: 'Guarde su primera clave API para comenzar.',
    addSecret: 'Agregar secreto',
    noResultsTitle: 'Ningún secreto coincide',
    noResultsSubtitle: 'Ninguna entrada coincide con su búsqueda o la categoría elegida.',
    resultsCount: '{count} secretos mostrados',

    modalNewTitle: 'Nuevo secreto',
    modalEditTitle: 'Editar secreto',
    closeSheet: 'Cerrar',
    fieldTitle: 'Nombre',
    fieldNamePlaceholder: 'Anthropic, GitHub, OpenAI…',
    fieldSecret: 'Valor del secreto',
    fieldSecretPlaceholder: 'Pegue el token aquí',
    fieldSecretKeepHint: 'Déjelo vacío para conservar el valor actual',
    fieldCategory: 'Categoría',
    fieldCategoryPlaceholder: 'IA',
    fieldTags: 'Etiquetas',
    fieldTagsPlaceholder: 'produccion, api, personal',
    fieldNotes: 'Notas',
    fieldNotesPlaceholder: 'Caduca en 2027, solo lectura',
    generateToken: 'Generar',
    save: 'Guardar',
    saving: 'Guardando',
    cancel: 'Cancelar',

    confirmDeleteTitle: 'Eliminar secreto',
    confirmDeleteMessage: 'Esta entrada cifrada se elimina de forma permanente. No se puede deshacer.',

    setupTitle: 'Configure su cofre',
    setupSubtitle: 'Elija una contraseña maestra para proteger sus secretos.',
    setupButton: 'Crear cofre',
    masterPasswordLabel: 'Contraseña maestra',
    confirmPasswordLabel: 'Confirmar contraseña maestra',
    masterPasswordPlaceholder: 'Mínimo 12 caracteres',

    loginTitle: 'Cofre bloqueado',
    loginSubtitle: 'Introduzca su contraseña maestra para continuar.',
    loginButton: 'Desbloquear',

    fieldRequired: 'Este campo es obligatorio.',
    passwordMismatch: 'Las contraseñas no coinciden.',
    passwordTooShort: 'La contraseña maestra debe tener al menos 12 caracteres.',
    invalidPassword: 'Contraseña maestra incorrecta.',
    rateLimited: 'Demasiados intentos fallidos. Inténtelo en 15 minutos.',
    connectionError: 'Error de conexión.',
    setupFailed: 'No se pudo crear el cofre.',
    saveFailed: 'No se pudo guardar el secreto.',

    revealAria: 'Mostrar el valor de {name}',
    hideAria: 'Ocultar el valor de {name}',
    unreadable: 'No se puede descifrar',
    lastUpdate: 'Actualizado {when}',
    deleteFailed: 'No se pudo eliminar el secreto.',
    showPassword: 'Mostrar la contraseña',
    hidePassword: 'Ocultar la contraseña',
    settings: 'Ajustes',
    settingsAppearance: 'Apariencia',
    theme: 'Tema',
    themeSystem: 'Sistema',
    themeLight: 'Claro',
    themeDark: 'Oscuro',
    settingsSecurity: 'Seguridad',
    autoLock: 'Bloqueo automático',
    autoLockHint: 'Tras este tiempo sin actividad',
    never: 'Nunca',
    revealFor: 'Valores mostrados',
    revealForHint: 'Se ocultan tras este plazo',
    sessionDuration: 'Mantener la sesión',
    sessionDurationHint: 'Después se vuelve a pedir la contraseña',
    changePassword: 'Cambiar la contraseña',
    currentPassword: 'Contraseña actual',
    newPassword: 'Nueva contraseña',
    confirmNewPassword: 'Confirmar la nueva contraseña',
    changePasswordHint: 'Se cerrará la sesión en los demás dispositivos.',
    passwordChanged: 'Contraseña cambiada.',
    otherDevices: 'Otros dispositivos conectados',
    signOutOthers: 'Desconectar',
    settingsFailed: 'No se pudieron guardar los ajustes.',
  },

  de: {
    appName: 'KeyStash',

    searchPlaceholder: 'Secret, Kategorie oder Tag suchen',
    searchLabel: 'Secret suchen',
    clearSearch: 'Suche löschen',

    allCategories: 'Alle',
    revealAll: 'Alle anzeigen',
    hideAll: 'Alle verbergen',
    categoriesLabel: 'Nach Kategorie filtern',

    newSecret: 'Neues Secret',
    lockVault: 'Sperren',
    themeToggle: 'Design wechseln',
    language: 'Sprache',

    copy: 'Kopieren',
    copied: 'Kopiert',
    copyAria: '{name} kopieren',
    actions: 'Aktionen',
    edit: 'Bearbeiten',
    delete: 'Löschen',
    emptyTitle: 'Ihr Tresor ist leer',
    emptySubtitle: 'Speichern Sie Ihren ersten API-Schlüssel, um zu beginnen.',
    addSecret: 'Secret hinzufügen',
    noResultsTitle: 'Keine passenden Secrets',
    noResultsSubtitle: 'Kein Eintrag passt zu Ihrer Suche oder der gewählten Kategorie.',
    resultsCount: '{count} Secrets angezeigt',

    modalNewTitle: 'Neues Secret',
    modalEditTitle: 'Secret bearbeiten',
    closeSheet: 'Schließen',
    fieldTitle: 'Name',
    fieldNamePlaceholder: 'Anthropic, GitHub, OpenAI…',
    fieldSecret: 'Secret-Wert',
    fieldSecretPlaceholder: 'Token hier einfügen',
    fieldSecretKeepHint: 'Leer lassen, um den aktuellen Wert zu behalten',
    fieldCategory: 'Kategorie',
    fieldCategoryPlaceholder: 'KI',
    fieldTags: 'Tags',
    fieldTagsPlaceholder: 'produktion, api, privat',
    fieldNotes: 'Notizen',
    fieldNotesPlaceholder: 'Läuft 2027 ab, nur lesen',
    generateToken: 'Generieren',
    save: 'Speichern',
    saving: 'Speichert',
    cancel: 'Abbrechen',

    confirmDeleteTitle: 'Secret löschen',
    confirmDeleteMessage: 'Dieser verschlüsselte Eintrag wird endgültig entfernt. Das kann nicht rückgängig gemacht werden.',

    setupTitle: 'Tresor einrichten',
    setupSubtitle: 'Wählen Sie ein Master-Passwort, um Ihre Secrets zu schützen.',
    setupButton: 'Tresor erstellen',
    masterPasswordLabel: 'Master-Passwort',
    confirmPasswordLabel: 'Master-Passwort bestätigen',
    masterPasswordPlaceholder: 'Mindestens 12 Zeichen',

    loginTitle: 'Tresor gesperrt',
    loginSubtitle: 'Geben Sie Ihr Master-Passwort ein, um fortzufahren.',
    loginButton: 'Entsperren',

    fieldRequired: 'Dieses Feld ist erforderlich.',
    passwordMismatch: 'Die Passwörter stimmen nicht überein.',
    passwordTooShort: 'Das Master-Passwort muss mindestens 12 Zeichen lang sein.',
    invalidPassword: 'Falsches Master-Passwort.',
    rateLimited: 'Zu viele fehlgeschlagene Versuche. In 15 Minuten erneut versuchen.',
    connectionError: 'Verbindungsfehler.',
    setupFailed: 'Der Tresor konnte nicht erstellt werden.',
    saveFailed: 'Das Secret konnte nicht gespeichert werden.',

    revealAria: 'Wert von {name} anzeigen',
    hideAria: 'Wert von {name} ausblenden',
    unreadable: 'Entschlüsselung nicht möglich',
    lastUpdate: 'Geändert {when}',
    deleteFailed: 'Das Secret konnte nicht gelöscht werden.',
    showPassword: 'Passwort anzeigen',
    hidePassword: 'Passwort ausblenden',
    settings: 'Einstellungen',
    settingsAppearance: 'Darstellung',
    theme: 'Design',
    themeSystem: 'System',
    themeLight: 'Hell',
    themeDark: 'Dunkel',
    settingsSecurity: 'Sicherheit',
    autoLock: 'Automatische Sperre',
    autoLockHint: 'Nach dieser Zeit ohne Aktivität',
    never: 'Nie',
    revealFor: 'Angezeigte Werte',
    revealForHint: 'Danach ausgeblendet',
    sessionDuration: 'Angemeldet bleiben',
    sessionDurationHint: 'Danach wird das Passwort erneut verlangt',
    changePassword: 'Passwort ändern',
    currentPassword: 'Aktuelles Passwort',
    newPassword: 'Neues Passwort',
    confirmNewPassword: 'Neues Passwort bestätigen',
    changePasswordHint: 'Ihre anderen Geräte werden abgemeldet.',
    passwordChanged: 'Passwort geändert.',
    otherDevices: 'Andere angemeldete Geräte',
    signOutOthers: 'Abmelden',
    settingsFailed: 'Die Einstellungen konnten nicht gespeichert werden.',
  },
};

/** Replaces {token} placeholders in a translated string. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
