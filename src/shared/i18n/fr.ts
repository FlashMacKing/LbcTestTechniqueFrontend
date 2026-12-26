// The reference: en.ts must have the same texts, or the type check fails.
// \u00a0 is the space that never starts a new line, before ":", "?" and "!" in French
export const fr = {
  common: {
    retry: 'Réessayer',
    backToConversations: 'Retour à mes conversations',
    newConversation: 'Nouvelle conversation',
    loading: 'Chargement en cours…',
    homeLink: 'leboncoin, accueil',
  },
  language: {
    // Announced after the change
    changed: 'L’application est maintenant en français.',
  },
  dates: {
    today: 'aujourd’hui',
    yesterday: 'hier',
    dayAndTime: (day: string, time: string) => `${day} à ${time}`,
  },
  comfort: {
    title: 'Confort de lecture',
    close: 'Fermer',
    textSize: 'Taille du texte',
    textSizes: { normal: 'Normale', large: 'Grande', 'x-large': 'Très grande' },
    readableFont: 'Police plus lisible',
    moreSpace: 'Plus d’espace',
    quickReplies: 'Réponses rapides',
  },
  notFoundPage: {
    title: 'Page introuvable',
    description: 'Cette page n’existe pas ou n’est plus disponible.',
  },
  errorPage: {
    title: 'Un problème est survenu',
    description: 'La page n’a pas pu s’afficher. Réessayez dans quelques instants.',
  },
  conversations: {
    pageTitle: 'Messages',
    pageDescription: 'Retrouvez vos échanges avec les autres utilisateurs de leboncoin.',
    listLabel: 'Conversations',
    search: 'Chercher une personne',
    found: (count: number) => (count === 1 ? '1 conversation trouvée' : `${count} conversations trouvées`),
    noneFound: 'Personne ne porte ce nom dans vos conversations.',
    someHidden: 'Certaines conversations n’ont pas pu être affichées.',
    skipToConversation: 'Aller à la conversation',
    emptyTitle: 'Aucune conversation',
    emptyDescription: 'Vos échanges avec les autres utilisateurs apparaîtront ici.',
    selectTitle: 'Sélectionnez une conversation',
    selectDescription: 'Choisissez un échange dans la liste pour lire ses messages.',
    unavailableTitle: 'Vos conversations sont indisponibles',
    unavailableDescription: 'Un problème technique nous empêche de les afficher. Réessayez dans quelques instants.',
  },
  conversation: {
    title: 'Conversation',
    titleWith: (name: string) => `Conversation avec ${name}`,
    lastMessage: 'Dernier message\u00a0: ',
    unavailableTitle: 'Cette conversation est indisponible',
    unavailableDescription: 'Un problème technique nous empêche de l’afficher. Réessayez dans quelques instants.',
  },
  messages: {
    listLabel: 'Messages',
    you: 'Vous',
    sent: 'Envoyé',
    someHidden: 'Certains messages n’ont pas pu être affichés.',
    emptyTitle: 'Aucun message',
    emptyDescription: (name: string) => `Écrivez votre premier message à ${name}.`,
  },
  // The detail completes the button for screen readers
  listen: {
    start: 'Écouter',
    startDetail: ' la conversation',
    stop: 'Arrêter',
    stopDetail: ' la lecture',
  },
  messageForm: {
    label: (name: string) => `Votre message à ${name}`,
    help: 'Entrée pour envoyer, Maj + Entrée pour aller à la ligne.',
    needsJavaScript: 'Activez JavaScript pour envoyer un message.',
    send: 'Envoyer',
    sendAgain: 'Réessayer l’envoi',
    sending: 'Envoi…',
    sent: 'Message envoyé.',
    checkInNewTab: 'Vérifier dans un nouvel onglet',
    tooLong: (max: number) => `Votre message est trop long\u00a0: ${max} caractères maximum.`,
    errors: {
      empty: { title: 'Écrivez un message avant de l’envoyer.', detail: '' },
      unavailable: {
        title: 'Message non envoyé à cause d’un problème technique.',
        detail: 'Votre texte est gardé ci-dessous. Réessayez dans quelques instants.',
      },
      uncertain: {
        title: 'Votre message a peut-être été envoyé.',
        detail: 'Vérifiez la conversation avant de le renvoyer.',
      },
      'not-found': { title: 'Cette conversation n’est plus disponible.', detail: '' },
      invalid: { title: 'Ce message ne peut pas être envoyé.', detail: '' },
    },
  },
  unsentMessage: {
    notSent: (name: string) => `Votre message à ${name} n’a pas été envoyé.`,
    perhapsSent: (name: string) => `Votre message à ${name} a peut-être été envoyé.`,
    find: 'Retrouver le message',
  },
  // The text fills the field. The short label is for narrow screens
  quickReplies: {
    label: 'Réponses rapides, à relire avant l’envoi',
    available: {
      text: 'Oui, toujours disponible.',
      label: 'Oui, toujours disponible',
      shortLabel: 'Toujours disponible',
    },
    visit: {
      text: 'Quand pouvez-vous passer\u00a0?',
      label: 'Quand pouvez-vous passer\u00a0?',
      shortLabel: 'Quand passer\u00a0?',
    },
    thanks: { text: 'Merci, bonne journée\u00a0!', label: 'Merci, bonne journée\u00a0!' },
  },
  userPicker: {
    title: 'À qui voulez-vous écrire\u00a0?',
    search: 'Nom de la personne',
    found: (count: number) => (count === 1 ? '1 personne trouvée' : `${count} personnes trouvées`),
    noneFound: 'Personne ne porte ce nom.',
    firstConversation: 'Première conversation',
    startWriting: 'Commencer à écrire',
    existingConversation: 'Vous vous parlez déjà',
    resume: 'Reprendre la conversation',
    opening: 'Ouverture…',
    userNotFound: 'Cet utilisateur n’est plus disponible.',
    notOpened: 'La conversation n’a pas pu être ouverte. Réessayez dans quelques instants.',
    emptyTitle: 'Aucun utilisateur disponible',
    emptyDescription: 'Il n’y a personne à qui écrire pour le moment.',
    unavailableTitle: 'Les utilisateurs sont indisponibles',
  },
}

export type Translations = typeof fr
