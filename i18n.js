'use strict';

/* =========================================================
   Langues : Kreyòl (ht), English (en), Français (fr)
   ========================================================= */

const LANGS = { ht: 'Kreyòl', en: 'English', fr: 'Français' };
const NUM_LOCALE = { fr: 'fr-FR', en: 'en-US', ht: 'fr-FR' };

const MONTHS = {
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ht: ['janvye', 'fevriye', 'mas', 'avril', 'me', 'jen', 'jiyè', 'out', 'septanm', 'oktòb', 'novanm', 'desanm']
};
const MONTHS_SHORT = {
  fr: ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  ht: ['jan', 'fev', 'mas', 'avr', 'me', 'jen', 'jiy', 'out', 'sep', 'okt', 'nov', 'des']
};
// Index = Date.getDay() (0 = dimanche)
const WEEKDAYS = {
  fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  ht: ['dimanch', 'lendi', 'madi', 'mèkredi', 'jedi', 'vandredi', 'samdi']
};
const WEEKDAYS_SHORT = {
  fr: ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  ht: ['dim', 'len', 'mad', 'mèk', 'jed', 'van', 'sam']
};

const I18N = {
  fr: {
    'nav.home': 'Bilan', 'nav.habits': 'Habitudes', 'nav.plan': 'Planning', 'nav.expenses': 'Dépenses', 'nav.notes': 'Notes', 'nav.add': 'Ajouter', 'nav.settings': 'Paramètres',
    'common.cancel': 'Annuler', 'common.confirm': 'Confirmer', 'common.save': 'Enregistrer', 'common.create': 'Créer', 'common.add': 'Ajouter', 'common.edit': 'Modifier', 'common.delete': 'Supprimer', 'common.close': 'Fermer',
    'common.undo': 'Annuler', 'common.today': "Aujourd'hui", 'common.seeAll': 'Tout voir', 'common.details': 'Détails', 'common.new': 'Nouveau', 'common.newF': 'Nouvelle', 'common.define': 'Définir',
    'common.validate': 'Valider', 'common.installApp': 'Installer', 'common.theme': 'Changer le thème', 'common.saved': 'Modifications enregistrées', 'common.icon': 'Icône', 'common.title': 'Titre', 'common.date': 'Date', 'common.category': 'Catégorie',
    'pwa.title': 'Installer Space sur votre téléphone', 'pwa.intro': "Ajoutez Space à l’écran d’accueil pour l’ouvrir comme une application.",
    'pwa.iosTitle': 'iPhone / iPad (Safari)', 'pwa.iosSteps': 'Ouvrez cette page dans Safari, touchez Partager, choisissez « Sur l’écran d’accueil », puis touchez Ajouter.',
    'pwa.androidTitle': 'Android (Chrome)', 'pwa.androidSteps': 'Ouvrez cette page dans Chrome, touchez le menu ⋮, choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil », puis confirmez.',
    'pwa.secure': 'L’installation PWA exige une adresse HTTPS. Un fichier ouvert directement depuis l’appareil (file://) ne peut pas être installé.',
    'pwa.data': 'Vos données restent dans le stockage local de ce navigateur sur cet appareil; elles ne sont pas synchronisées. Gardez une copie JSON depuis Paramètres pour les sauvegarder.',
    'pwa.done': 'Compris',
    'field.iconColor': "Couleur de l'icône", 'iconColor.none': 'Aucune couleur', 'iconColor.blue': 'Bleu', 'iconColor.purple': 'Violet', 'iconColor.pink': 'Rose', 'iconColor.orange': 'Orange', 'iconColor.yellow': 'Jaune', 'iconColor.red': 'Rouge', 'iconColor.gray': 'Gris',
    'unit.day': 'j',
    'greet.morning': 'Bonjour', 'greet.afternoon': 'Bel après-midi', 'greet.evening': 'Bonsoir',
    'name.title': 'Comment vous appeler ?', 'name.hint': 'Votre nom apparaîtra dans votre accueil personnalisé.', 'name.placeholder': 'Votre nom', 'name.continue': 'Continuer', 'name.required': 'Veuillez saisir votre nom pour continuer.',
    'home.done': '{n}% accompli', 'home.none': 'Aucun rituel configuré', 'home.sub': 'Faits aujourd\'hui : {done}/{total}',
    'home.rituals': 'Rituels du jour', 'home.agenda': 'Agenda du jour', 'home.finance': 'Finance & Budget', 'home.today': "Aujourd'hui", 'home.month': 'Ce mois', 'home.remaining': 'Restant',
    'home.savingsMonth': 'Épargne nette ce mois', 'home.savingsTotal': 'Épargne disponible', 'home.goal': "Objectif d'épargne du mois", 'home.limit': 'Limite {amount}', 'home.limitOver': 'Limite dépassée',
    'home.noRituals': "Aucun rituel actif aujourd'hui.", 'home.noAgenda': "Rien de prévu aujourd'hui.", 'home.planIt': 'Planifier', 'home.more': '+ {n} autre(s)',
    'habits.title': 'Habitudes', 'habits.sub': 'Construisez votre discipline au quotidien', 'habits.history': 'Historique', 'habits.allHabits': 'Toutes les habitudes', 'habits.hint': 'Touchez un carré pour voir le détail',
    'legend.less': 'Moins', 'legend.more': 'Plus', 'hm.streak': 'Série actuelle', 'hm.best': 'Meilleure série', 'hm.active': 'Jours actifs', 'hm.done': 'Fait', 'hm.notDone': 'Non fait', 'hm.none': 'Aucun rituel', 'hm.count': '{d}/{t} faits',
    'filter.all': 'Tous', 'filter.habit': 'Habitudes', 'filter.task': 'Tâches', 'habits.empty': 'Aucun élément dans cette section.', 'type.habit': 'Habitude', 'type.task': 'Tâche',
    'habit.new': 'Nouvel objectif', 'habit.edit': 'Modifier', 'habit.ph': "ex. Boire 2L d'eau, Lire 20 pages…", 'field.type': 'Type', 'type.habitLong': 'Habitude quotidienne', 'type.taskLong': 'Tâche ponctuelle',
    'habit.added': 'Objectif ajouté', 'habit.deleted': 'Objectif supprimé',
    'cat.Santé': 'Santé & Corps', 'cat.Productivité': 'Productivité', 'cat.Apprentissage': 'Apprentissage', 'cat.Personnel': 'Personnel',
    'cat.Nourriture': 'Nourriture', 'cat.Transport': 'Transport', 'cat.Factures': 'Factures', 'cat.Loisirs': 'Loisirs', 'cat.Épargne': 'Épargne', 'cat.Autre': 'Autre',
    'plan.title': 'Planning', 'plan.sub': 'Organisez votre journée', 'plan.agenda': 'Agenda', 'plan.count': '{d}/{t} faits', 'plan.quick': 'Ajouter une tâche…',
    'plan.empty': 'Rien de prévu ce jour-là.', 'plan.allDay': 'Toute la journée', 'plan.new': 'Nouvel événement', 'plan.edit': "Modifier l'événement", 'plan.ph': 'ex. Rendez-vous, Appel, Courses…',
    'plan.start': 'Début', 'plan.end': 'Fin', 'plan.alert': 'Rappel', 'plan.alertHint': "Le rappel s'affiche à l'heure choisie quand l'application est ouverte ou installée sur votre téléphone.",
    'plan.added': 'Événement planifié', 'plan.deleted': 'Événement supprimé', 'plan.prevMonth': 'Mois précédent', 'plan.nextMonth': 'Mois suivant', 'plan.hasAlert': 'Avec rappel',
    'alert.none': 'Aucun', 'alert.atTime': "À l'heure", 'alert.min': '{n} min avant', 'alert.hour': '{n} h avant', 'alert.day': '{n} jour avant', 'alert.sameDay': 'Le jour même (09:00)', 'alert.dayBefore': 'La veille (09:00)', 'alert.2days': '2 jours avant (09:00)',
    'mood.title': 'Humeur', 'mood.ask': 'Comment vous sentez-vous maintenant ?', 'mood.m1': 'Très mal', 'mood.m2': 'Pas bien', 'mood.m3': 'Moyen', 'mood.m4': 'Bien', 'mood.m5': 'Super',
    'mood.notePh': 'Écrivez une petite note sur votre humeur…', 'mood.photo': 'Photo', 'mood.save': 'Enregistrer dans Notes', 'mood.saved': 'Enregistré dans Notes', 'mood.view': 'Voir',
    'mood.last': 'Dernière humeur : {mood} • {time}', 'mood.noteTitle': 'Humeur : {mood}', 'plan.color': 'Couleur', 'note.photo': 'Photo', 'toast.photoFail': 'Impossible de charger cette photo', 'toast.moodSaved': 'Humeur enregistrée dans Notes',
    'rem.title': 'Rappel', 'rem.allDay': 'Toute la journée', 'rem.done': 'Terminé', 'rem.ok': 'OK',
    'notes.title': 'Notes', 'notes.sub': 'Vos idées, listes et pensées', 'notes.search': 'Rechercher', 'notes.pinned': 'Épinglées', 'notes.today': "Aujourd'hui", 'notes.week': '7 derniers jours', 'notes.earlier': 'Plus ancien',
    'notes.empty': 'Aucune note. Touchez « Nouvelle » pour commencer.', 'notes.noResult': 'Aucun résultat.', 'notes.untitled': 'Sans titre', 'notes.noText': 'Aucun texte supplémentaire',
    'note.title': 'Titre', 'note.body': 'Écrivez ici…', 'note.back': 'Retour aux notes', 'note.pin': 'Épingler', 'note.unpin': 'Désépingler', 'note.deleted': 'Note supprimée', 'note.saved': 'Enregistré',
    'exp.title': 'Dépenses', 'exp.sub': 'Ce que vous dépensez et mettez de côté', 'exp.totalSpent': 'Total dépensé', 'exp.totalSaved': 'Épargne nette du mois', 'exp.savingsBalance': 'Épargne disponible', 'exp.paidBySavings': "Payé avec l'épargne",
    'debt.title': 'Dettes', 'debt.iOwe': 'Je dois', 'debt.owedToMe': 'On me doit', 'debt.direction': 'Type de dette', 'debt.person': 'Nom de la personne', 'debt.original': 'Montant initial', 'debt.photo': 'Photo facultative', 'debt.choosePhoto': 'Choisir une photo', 'debt.removePhoto': 'Retirer la photo',
    'debt.payment': 'Enregistrer un paiement', 'debt.paid': 'Payé', 'debt.remaining': 'Reste', 'debt.settled': 'Soldé', 'debt.empty': 'Aucune dette enregistrée.', 'debt.deleted': 'Dette supprimée', 'debt.invalid': 'Montant invalide ou inférieur aux paiements enregistrés.', 'debt.invalidPayment': 'Le paiement doit être positif et ne pas dépasser le reste.', 'debt.deletePayment': 'Supprimer le paiement', 'debt.confirmPaymentDelete': 'Supprimer ce paiement ?', 'debt.separate': 'Les dettes et paiements ne sont pas ajoutés automatiquement aux dépenses ou à l’épargne.', 'debt.monthSummary': 'Bilan du mois terminé : {month}',
    'debt.history': 'Historique des paiements', 'debt.paymentSent': 'Payé', 'debt.paymentReceived': 'Reçu', 'debt.noPayments': 'Aucun paiement', 'debt.statement': 'Relevé PDF', 'debt.receipt': 'Reçu PDF', 'debt.pdfTitle': 'Document de dette', 'debt.pdfDetails': 'Détails', 'debt.pdfOwner': 'Document créé par',
    'debt.congratsPaid': 'Félicitations ! Vous avez entièrement remboursé votre dette.', 'debt.congratsRecipient': 'Félicitations {name} ! Votre dette est entièrement remboursée. Merci pour votre paiement.', 'debt.pdfDescription': 'Document pour {name}, avec le montant et l’historique des paiements.', 'debt.pdfReady': 'Le PDF est prêt à partager ou télécharger.', 'debt.pdfDownloadHint': 'Téléchargez le PDF pour l’envoyer dans votre messagerie.', 'debt.download': 'Télécharger', 'debt.share': 'Partager', 'debt.retry': 'Réessayer', 'debt.shareFailed': 'Partage impossible. Vous pouvez télécharger le PDF.',
    'exp.goals': 'Objectifs', 'exp.savingsMonth': 'Épargne nette du mois', 'exp.dailyLimit': 'Limite de dépense par jour', 'exp.history6': '6 derniers mois', 'legend.spent': 'Dépenses', 'legend.saved': 'Épargne nette', 'legend.withdrawn': 'Épargne nette négative',
    'exp.all': 'Toutes', 'exp.empty': 'Aucune opération pour ce mois.', 'exp.noSpend': 'Aucune dépense ce mois-ci',
    'goal.none': 'Aucun objectif défini. Appuyez sur « Définir ».', 'goal.left': 'Il reste {amount} à épargner', 'goal.reached': 'Objectif atteint !', 'limit.none': 'Aucune limite définie.',
    'limit.over': "Dépassée de {amount} aujourd'hui", 'limit.left': "Il reste {amount} aujourd'hui",
    'exp.new': 'Nouvelle opération', 'exp.edit': "Modifier l'opération", 'kind.expense': 'Dépense', 'kind.saving': 'Épargne', 'field.amount': 'Montant', 'field.desc': 'Description',
    'exp.ph': 'ex. Courses, Restaurant, Mise de côté…', 'field.source': 'Comment payez-vous cette dépense ?', 'source.budget': 'Budget', 'source.savings': 'Épargne', 'source.explainer': "Choisir l'épargne déduit le montant de votre solde d'épargne.", 'source.available': 'Épargne disponible : {amount}',
    'err.noSavings': 'Épargne insuffisante (disponible : {amount})', 'err.depositUsed': 'Impossible : cette épargne a déjà servi à payer des dépenses.', 'exp.added': 'Dépense ajoutée', 'saving.added': 'Épargne ajoutée', 'exp.overLimit': 'Limite de dépense du jour dépassée', 'exp.deleted': 'Opération supprimée', 'exp.fromSavings': 'Épargne',
    'goals.title': 'Objectifs', 'goals.savings': "Objectif d'épargne par mois", 'goals.savingsPh': '0 = aucun objectif', 'goals.daily': 'Limite de dépense par jour', 'goals.dailyPh': '0 = aucune limite', 'goals.saved': 'Objectifs enregistrés',
    'set.title': 'Paramètres', 'set.name': 'Votre nom', 'set.language': 'Langue', 'set.currency': 'Devise', 'cur.HTG': 'Gourde haïtienne (G)', 'cur.USD': 'Dollar américain ($)', 'cur.EUR': 'Euro (€)', 'set.budget': 'Budget mensuel cible',
    'set.backup': 'Sauvegarde', 'set.report': 'Rapport', 'range.month': 'Ce mois-ci', 'range.30': '30 derniers jours', 'range.90': '90 derniers jours', 'range.all': "Tout l'historique",
    'set.pdf': 'Sauvegarder en PDF', 'set.json': 'Copie JSON', 'set.restore': 'Restaurer', 'set.pdfHint': 'Le PDF est un rapport lisible. Pour restaurer vos données sur un autre appareil, gardez aussi la copie JSON.',
    'set.reset': 'Remettre à zéro', 'set.notif': 'Notifications', 'notif.enable': 'Activer', 'notif.on': 'Activées', 'notif.off': 'Désactivées', 'notif.localOnly': 'Rappels locaux uniquement', 'notif.loading': 'Vérification…', 'notif.unavailable': 'Service momentanément indisponible', 'notif.blocked': 'Bloquées dans le navigateur', 'notif.unsupported': 'Non disponibles sur cet appareil',
    'notif.hint': "Activez les notifications pour recevoir vos rappels même quand l’application est fermée. Sur iPhone, installez d’abord l’application sur l’écran d’accueil.",
    'notif.promptTitle': 'Recevoir vos rappels ?', 'notif.promptBody': 'Autorisez les notifications pour recevoir vos rappels même quand Space est fermé. Vous pourrez modifier ce choix dans les réglages de votre téléphone.',
    'notif.promptEnable': 'Activer les notifications', 'notif.promptLater': 'Plus tard', 'notif.failed': 'Impossible d’activer les notifications. Réessayez plus tard.', 'notif.scheduleFail': 'Un rappel n’a pas pu être synchronisé. Vérifiez votre connexion.',
    'notif.personal': 'Bonjour {name}, pensez à vous : {message}',
    'toast.currency': 'Devise modifiée (les montants ne sont pas convertis)', 'toast.budget': 'Budget sauvegardé', 'toast.storage': 'Stockage plein : sauvegarde impossible', 'toast.pdfOk': 'PDF téléchargé',
    'toast.pdfFail': 'PDF indisponible : connectez-vous une première fois à Internet', 'toast.jsonOk': 'Copie JSON téléchargée', 'toast.restored': 'Données restaurées', 'toast.badFile': 'Fichier de sauvegarde invalide',
    'toast.badJson': 'Erreur dans le fichier JSON', 'toast.notifOn': 'Notifications activées', 'toast.notifOff': 'Notifications bloquées : autorisez-les dans le navigateur', 'toast.generating': 'Génération du PDF…',
    'confirm.title': 'Confirmation', 'toast.resetFailed': 'Impossible de supprimer les données locales.',
    'confirm.import': 'Remplacer toutes vos données actuelles par celles de ce fichier ?', 'confirm.reset': 'Voulez-vous supprimer toutes vos habitudes, événements, notes, dettes et dépenses locales ?',
    'quick.title': 'Ajouter', 'quick.habit': 'Habitude ou tâche', 'quick.habitSub': 'Un rituel à répéter ou une tâche ponctuelle', 'quick.plan': 'Planifier', 'quick.planSub': "Ajouter à l'agenda d'un jour",
    'quick.expense': 'Dépense ou épargne', 'quick.expenseSub': "Noter une opération d'argent", 'quick.note': 'Note', 'quick.noteSub': 'Écrire une idée ou une liste',
    'pdf.range': 'Rapport : {label}  •  du {from} au {to}', 'pdf.generated': 'Généré le {date}', 'pdf.kpi.rate': 'Réalisation habitudes', 'pdf.kpi.active': 'Jours actifs', 'pdf.kpi.spent': 'Dépensé', 'pdf.kpi.saved': 'Épargne nette',
    'pdf.habits': 'Habitudes', 'pdf.tasks': 'Tâches ponctuelles', 'pdf.planning': 'Planning', 'pdf.expenses': 'Dépenses & épargne', 'pdf.notes': 'Notes', 'pdf.col.habit': 'Habitude', 'pdf.col.category': 'Catégorie', 'pdf.col.streak': 'Série',
    'pdf.col.best': 'Meilleure', 'pdf.col.days': 'Jours faits', 'pdf.col.task': 'Tâche', 'pdf.col.status': 'Statut', 'pdf.doneOn': 'Fait le {date}', 'pdf.todo': 'À faire', 'pdf.doneS': 'Fait', 'pdf.col.time': 'Heure',
    'pdf.col.total': 'Total', 'pdf.col.share': 'Part', 'pdf.col.date': 'Date', 'pdf.col.desc': 'Description', 'pdf.col.amount': 'Montant', 'pdf.totalSpent': 'Total dépensé', 'pdf.totalSavingsPaid': "Payé avec l'épargne", 'pdf.savingsBalance': 'Épargne disponible',
    'pdf.noHabits': 'Aucune habitude enregistrée.', 'pdf.noPlan': 'Aucun événement sur cette période.', 'pdf.noNotes': 'Aucune note sur cette période.', 'pdf.noOps': 'Aucune opération sur cette période.', 'pdf.page': 'Page {i} / {n}', 'pdf.viaSavings': '(épargne)', 'pdf.allDay': 'Journée'
  },

  en: {
    'nav.home': 'Overview', 'nav.habits': 'Habits', 'nav.plan': 'Calendar', 'nav.expenses': 'Spending', 'nav.notes': 'Notes', 'nav.add': 'Add', 'nav.settings': 'Settings',
    'common.cancel': 'Cancel', 'common.confirm': 'Confirm', 'common.save': 'Save', 'common.create': 'Create', 'common.add': 'Add', 'common.edit': 'Edit', 'common.delete': 'Delete', 'common.close': 'Close',
    'common.undo': 'Undo', 'common.today': 'Today', 'common.seeAll': 'See all', 'common.details': 'Details', 'common.new': 'New', 'common.newF': 'New', 'common.define': 'Set',
    'common.validate': 'Apply', 'common.installApp': 'Install', 'common.theme': 'Change theme', 'common.saved': 'Changes saved', 'common.icon': 'Icon', 'common.title': 'Title', 'common.date': 'Date', 'common.category': 'Category',
    'pwa.title': 'Install Space on your phone', 'pwa.intro': 'Add Space to your Home Screen to open it like an app.',
    'pwa.iosTitle': 'iPhone / iPad (Safari)', 'pwa.iosSteps': 'Open this page in Safari, tap Share, choose “Add to Home Screen”, then tap Add.',
    'pwa.androidTitle': 'Android (Chrome)', 'pwa.androidSteps': 'Open this page in Chrome, tap the ⋮ menu, choose “Install app” or “Add to Home screen”, then confirm.',
    'pwa.secure': 'PWA installation requires an HTTPS address. A file opened directly from the device (file://) cannot be installed.',
    'pwa.data': 'Your data stays in this browser’s local storage on this device; it is not synced. Keep a JSON copy from Settings as a backup.',
    'pwa.done': 'Got it',
    'field.iconColor': 'Icon color', 'iconColor.none': 'No color', 'iconColor.blue': 'Blue', 'iconColor.purple': 'Purple', 'iconColor.pink': 'Pink', 'iconColor.orange': 'Orange', 'iconColor.yellow': 'Yellow', 'iconColor.red': 'Red', 'iconColor.gray': 'Gray',
    'unit.day': 'd',
    'greet.morning': 'Good morning', 'greet.afternoon': 'Good afternoon', 'greet.evening': 'Good evening',
    'name.title': 'What should we call you?', 'name.hint': 'Your name will appear in your personalized greeting.', 'name.placeholder': 'Your name', 'name.continue': 'Continue', 'name.required': 'Enter your name to continue.',
    'home.done': '{n}% done', 'home.none': 'No habits set up', 'home.sub': 'Done today: {done}/{total}',
    'home.rituals': "Today's habits", 'home.agenda': "Today's agenda", 'home.finance': 'Finance & Budget', 'home.today': 'Today', 'home.month': 'This month', 'home.remaining': 'Left',
    'home.savingsMonth': 'Net saved this month', 'home.savingsTotal': 'Available savings', 'home.goal': 'Savings goal this month', 'home.limit': 'Limit {amount}', 'home.limitOver': 'Limit exceeded',
    'home.noRituals': 'No active habits today.', 'home.noAgenda': 'Nothing planned today.', 'home.planIt': 'Plan something', 'home.more': '+ {n} more',
    'habits.title': 'Habits', 'habits.sub': 'Build your discipline every day', 'habits.history': 'History', 'habits.allHabits': 'All habits', 'habits.hint': 'Tap a square to see details',
    'legend.less': 'Less', 'legend.more': 'More', 'hm.streak': 'Current streak', 'hm.best': 'Best streak', 'hm.active': 'Active days', 'hm.done': 'Done', 'hm.notDone': 'Not done', 'hm.none': 'No habits', 'hm.count': '{d}/{t} done',
    'filter.all': 'All', 'filter.habit': 'Habits', 'filter.task': 'Tasks', 'habits.empty': 'Nothing in this section.', 'type.habit': 'Habit', 'type.task': 'Task',
    'habit.new': 'New goal', 'habit.edit': 'Edit', 'habit.ph': 'e.g. Drink 2L of water, Read 20 pages…', 'field.type': 'Type', 'type.habitLong': 'Daily habit', 'type.taskLong': 'One-off task',
    'habit.added': 'Goal added', 'habit.deleted': 'Goal deleted',
    'cat.Santé': 'Health & Body', 'cat.Productivité': 'Productivity', 'cat.Apprentissage': 'Learning', 'cat.Personnel': 'Personal',
    'cat.Nourriture': 'Food', 'cat.Transport': 'Transport', 'cat.Factures': 'Bills', 'cat.Loisirs': 'Leisure', 'cat.Épargne': 'Savings', 'cat.Autre': 'Other',
    'plan.title': 'Calendar', 'plan.sub': 'Organise your day', 'plan.agenda': 'Agenda', 'plan.count': '{d}/{t} done', 'plan.quick': 'Add a task…',
    'plan.empty': 'Nothing planned that day.', 'plan.allDay': 'All day', 'plan.new': 'New event', 'plan.edit': 'Edit event', 'plan.ph': 'e.g. Meeting, Call, Groceries…',
    'plan.start': 'Starts', 'plan.end': 'Ends', 'plan.alert': 'Reminder', 'plan.alertHint': 'The reminder shows at the chosen time while the app is open or installed on your phone.',
    'plan.added': 'Event scheduled', 'plan.deleted': 'Event deleted', 'plan.prevMonth': 'Previous month', 'plan.nextMonth': 'Next month', 'plan.hasAlert': 'Has reminder',
    'alert.none': 'None', 'alert.atTime': 'At time of event', 'alert.min': '{n} min before', 'alert.hour': '{n} h before', 'alert.day': '{n} day before', 'alert.sameDay': 'Same day (09:00)', 'alert.dayBefore': 'Day before (09:00)', 'alert.2days': '2 days before (09:00)',
    'mood.title': 'Mood', 'mood.ask': 'How are you feeling right now?', 'mood.m1': 'Awful', 'mood.m2': 'Bad', 'mood.m3': 'Okay', 'mood.m4': 'Good', 'mood.m5': 'Great',
    'mood.notePh': 'Write a short note about your mood…', 'mood.photo': 'Photo', 'mood.save': 'Save to Notes', 'mood.saved': 'Saved to Notes', 'mood.view': 'View',
    'mood.last': 'Last mood: {mood} • {time}', 'mood.noteTitle': 'Mood: {mood}', 'plan.color': 'Color', 'note.photo': 'Photo', 'toast.photoFail': "Couldn't load this photo", 'toast.moodSaved': 'Mood saved to Notes',
    'rem.title': 'Reminder', 'rem.allDay': 'All day', 'rem.done': 'Done', 'rem.ok': 'OK',
    'notes.title': 'Notes', 'notes.sub': 'Your ideas, lists and thoughts', 'notes.search': 'Search', 'notes.pinned': 'Pinned', 'notes.today': 'Today', 'notes.week': 'Previous 7 days', 'notes.earlier': 'Earlier',
    'notes.empty': 'No notes yet. Tap “New” to start.', 'notes.noResult': 'No results.', 'notes.untitled': 'Untitled', 'notes.noText': 'No additional text',
    'note.title': 'Title', 'note.body': 'Write here…', 'note.back': 'Back to notes', 'note.pin': 'Pin', 'note.unpin': 'Unpin', 'note.deleted': 'Note deleted', 'note.saved': 'Saved',
    'exp.title': 'Spending', 'exp.sub': 'What you spend and set aside', 'exp.totalSpent': 'Total spent', 'exp.totalSaved': 'Net saved this month', 'exp.savingsBalance': 'Available savings', 'exp.paidBySavings': 'Paid from savings',
    'debt.title': 'Debts', 'debt.iOwe': 'I owe', 'debt.owedToMe': 'Owed to me', 'debt.direction': 'Debt type', 'debt.person': 'Person’s name', 'debt.original': 'Original amount', 'debt.photo': 'Optional photo', 'debt.choosePhoto': 'Choose a photo', 'debt.removePhoto': 'Remove photo',
    'debt.payment': 'Record payment', 'debt.paid': 'Paid', 'debt.remaining': 'Remaining', 'debt.settled': 'Settled', 'debt.empty': 'No debts recorded.', 'debt.deleted': 'Debt deleted', 'debt.invalid': 'Invalid amount or less than recorded payments.', 'debt.invalidPayment': 'Payment must be positive and no more than the remaining balance.', 'debt.deletePayment': 'Delete payment', 'debt.confirmPaymentDelete': 'Delete this payment?', 'debt.separate': 'Debts and payments are not automatically added to spending or savings.', 'debt.monthSummary': 'Completed month summary: {month}',
    'debt.history': 'Payment history', 'debt.paymentSent': 'Paid', 'debt.paymentReceived': 'Received', 'debt.noPayments': 'No payments', 'debt.statement': 'PDF statement', 'debt.receipt': 'PDF receipt', 'debt.pdfTitle': 'Debt document', 'debt.pdfDetails': 'Details', 'debt.pdfOwner': 'Created by',
    'debt.congratsPaid': 'Congratulations! You have paid off your debt.', 'debt.congratsRecipient': 'Congratulations {name}! Your debt is fully paid. Thank you for your payment.', 'debt.pdfDescription': 'Document for {name}, with the amount and payment history.', 'debt.pdfReady': 'The PDF is ready to share or download.', 'debt.pdfDownloadHint': 'Download the PDF to send it in your messaging app.', 'debt.download': 'Download', 'debt.share': 'Share', 'debt.retry': 'Try again', 'debt.shareFailed': 'Could not share. You can download the PDF.',
    'exp.goals': 'Goals', 'exp.savingsMonth': 'Net saved this month', 'exp.dailyLimit': 'Daily spending limit', 'exp.history6': 'Last 6 months', 'legend.spent': 'Spent', 'legend.saved': 'Net savings', 'legend.withdrawn': 'Negative net savings',
    'exp.all': 'All', 'exp.empty': 'No transactions this month.', 'exp.noSpend': 'No spending this month',
    'goal.none': 'No goal set. Tap “Set”.', 'goal.left': '{amount} left to save', 'goal.reached': 'Goal reached!', 'limit.none': 'No limit set.',
    'limit.over': 'Over by {amount} today', 'limit.left': '{amount} left today',
    'exp.new': 'New transaction', 'exp.edit': 'Edit transaction', 'kind.expense': 'Expense', 'kind.saving': 'Savings', 'field.amount': 'Amount', 'field.desc': 'Description',
    'exp.ph': 'e.g. Groceries, Restaurant, Set aside…', 'field.source': 'How are you paying for this expense?', 'source.budget': 'Budget', 'source.savings': 'Savings', 'source.explainer': 'Choosing Savings deducts this amount from your savings balance.', 'source.available': 'Savings available: {amount}',
    'err.noSavings': 'Not enough savings (available: {amount})', 'err.depositUsed': 'Not possible: these savings were already used to pay expenses.', 'exp.added': 'Expense added', 'saving.added': 'Savings added', 'exp.overLimit': "Today's spending limit exceeded", 'exp.deleted': 'Transaction deleted', 'exp.fromSavings': 'Savings',
    'goals.title': 'Goals', 'goals.savings': 'Monthly savings goal', 'goals.savingsPh': '0 = no goal', 'goals.daily': 'Daily spending limit', 'goals.dailyPh': '0 = no limit', 'goals.saved': 'Goals saved',
    'set.title': 'Settings', 'set.name': 'Your name', 'set.language': 'Language', 'set.currency': 'Currency', 'cur.HTG': 'Haitian gourde (G)', 'cur.USD': 'US dollar ($)', 'cur.EUR': 'Euro (€)', 'set.budget': 'Monthly budget target',
    'set.backup': 'Backup', 'set.report': 'Report', 'range.month': 'This month', 'range.30': 'Last 30 days', 'range.90': 'Last 90 days', 'range.all': 'Full history',
    'set.pdf': 'Save as PDF', 'set.json': 'JSON copy', 'set.restore': 'Restore', 'set.pdfHint': 'The PDF is a readable report. To restore your data on another device, also keep the JSON copy.',
    'set.reset': 'Reset everything', 'set.notif': 'Notifications', 'notif.enable': 'Enable', 'notif.on': 'Enabled', 'notif.off': 'Off', 'notif.localOnly': 'Local reminders only', 'notif.loading': 'Checking…', 'notif.unavailable': 'Service temporarily unavailable', 'notif.blocked': 'Blocked in the browser', 'notif.unsupported': 'Not available on this device',
    'notif.hint': 'Enable notifications to receive reminders while the app is closed. On iPhone, install the app on your Home Screen first.',
    'notif.promptTitle': 'Get your reminders?', 'notif.promptBody': 'Allow notifications to receive reminders while Space is closed. You can change this any time in your phone settings.',
    'notif.promptEnable': 'Enable notifications', 'notif.promptLater': 'Not now', 'notif.failed': 'Could not enable notifications. Please try again later.', 'notif.scheduleFail': 'A reminder could not be synced. Check your connection.',
    'notif.personal': 'Hi {name}, a reminder for you: {message}',
    'toast.currency': 'Currency changed (amounts are not converted)', 'toast.budget': 'Budget saved', 'toast.storage': 'Storage full: cannot save', 'toast.pdfOk': 'PDF downloaded',
    'toast.pdfFail': 'PDF unavailable: connect to the Internet once first', 'toast.jsonOk': 'JSON copy downloaded', 'toast.restored': 'Data restored', 'toast.badFile': 'Invalid backup file',
    'toast.badJson': 'Error in the JSON file', 'toast.notifOn': 'Notifications enabled', 'toast.notifOff': 'Notifications blocked: allow them in your browser', 'toast.generating': 'Creating PDF…',
    'confirm.title': 'Confirmation', 'toast.resetFailed': 'Unable to remove local data.',
    'confirm.import': 'Replace all your current data with the contents of this file?', 'confirm.reset': 'Delete all your local habits, events, notes, debts and expenses?',
    'quick.title': 'Add', 'quick.habit': 'Habit or task', 'quick.habitSub': 'A routine to repeat or a one-off task', 'quick.plan': 'Schedule', 'quick.planSub': "Add to a day's agenda",
    'quick.expense': 'Expense or savings', 'quick.expenseSub': 'Record a money transaction', 'quick.note': 'Note', 'quick.noteSub': 'Write an idea or a list',
    'pdf.range': 'Report: {label}  •  {from} to {to}', 'pdf.generated': 'Generated on {date}', 'pdf.kpi.rate': 'Habit completion', 'pdf.kpi.active': 'Active days', 'pdf.kpi.spent': 'Spent', 'pdf.kpi.saved': 'Net saved',
    'pdf.habits': 'Habits', 'pdf.tasks': 'One-off tasks', 'pdf.planning': 'Calendar', 'pdf.expenses': 'Spending & savings', 'pdf.notes': 'Notes', 'pdf.col.habit': 'Habit', 'pdf.col.category': 'Category', 'pdf.col.streak': 'Streak',
    'pdf.col.best': 'Best', 'pdf.col.days': 'Days done', 'pdf.col.task': 'Task', 'pdf.col.status': 'Status', 'pdf.doneOn': 'Done on {date}', 'pdf.todo': 'To do', 'pdf.doneS': 'Done', 'pdf.col.time': 'Time',
    'pdf.col.total': 'Total', 'pdf.col.share': 'Share', 'pdf.col.date': 'Date', 'pdf.col.desc': 'Description', 'pdf.col.amount': 'Amount', 'pdf.totalSpent': 'Total spent', 'pdf.totalSavingsPaid': 'Paid from savings', 'pdf.savingsBalance': 'Savings available',
    'pdf.noHabits': 'No habits recorded.', 'pdf.noPlan': 'No events in this period.', 'pdf.noNotes': 'No notes in this period.', 'pdf.noOps': 'No transactions in this period.', 'pdf.page': 'Page {i} / {n}', 'pdf.viaSavings': '(savings)', 'pdf.allDay': 'All day'
  },

  ht: {
    'nav.home': 'Rezime', 'nav.habits': 'Abitid', 'nav.plan': 'Kalandriye', 'nav.expenses': 'Depans', 'nav.notes': 'Nòt', 'nav.add': 'Ajoute', 'nav.settings': 'Paramèt',
    'common.cancel': 'Anile', 'common.confirm': 'Konfime', 'common.save': 'Sove', 'common.create': 'Kreye', 'common.add': 'Ajoute', 'common.edit': 'Modifye', 'common.delete': 'Efase', 'common.close': 'Fèmen',
    'common.undo': 'Defè', 'common.today': 'Jodi a', 'common.seeAll': 'Wè tout', 'common.details': 'Detay', 'common.new': 'Nouvo', 'common.newF': 'Nouvo', 'common.define': 'Defini',
    'common.validate': 'Valide', 'common.installApp': 'Enstale', 'common.theme': 'Chanje tèm nan', 'common.saved': 'Modifikasyon sove', 'common.icon': 'Ikòn', 'common.title': 'Tit', 'common.date': 'Dat', 'common.category': 'Kategori',
    'pwa.title': 'Enstale Space sou telefòn ou', 'pwa.intro': 'Ajoute Space sou ekran telefòn ou pou ouvri l tankou yon aplikasyon.',
    'pwa.iosTitle': 'iPhone / iPad (Safari)', 'pwa.iosSteps': 'Ouvri paj sa a nan Safari, peze Pataje, chwazi « Ajoute sou ekran dakèy », epi peze Ajoute.',
    'pwa.androidTitle': 'Android (Chrome)', 'pwa.androidSteps': 'Ouvri paj sa a nan Chrome, peze meni ⋮ a, chwazi « Enstale aplikasyon an » oswa « Ajoute sou ekran dakèy », epi konfime.',
    'pwa.secure': 'Pou enstale PWA a, adrès la dwe HTTPS. Ou pa ka enstale yon fichye ou louvri dirèkteman sou aparèy la (file://).',
    'pwa.data': 'Done yo rete nan depo lokal navigatè sa a sou aparèy sa a; yo pa senkronize. Kenbe yon kopi JSON nan Paramèt kòm sovgad.',
    'pwa.done': 'Mwen konprann',
    'field.iconColor': 'Koulè ikon an', 'iconColor.none': 'Okenn koulè', 'iconColor.blue': 'Ble', 'iconColor.purple': 'Vyolèt', 'iconColor.pink': 'Woz', 'iconColor.orange': 'Zoranj', 'iconColor.yellow': 'Jòn', 'iconColor.red': 'Wouj', 'iconColor.gray': 'Gri',
    'unit.day': 'j',
    'greet.morning': 'Bonjou', 'greet.afternoon': 'Bon apremidi', 'greet.evening': 'Bonswa',
    'name.title': 'Kijan pou nou rele w?', 'name.hint': 'Non w ap parèt nan salitasyon pèsonèl ou.', 'name.placeholder': 'Non ou', 'name.continue': 'Kontinye', 'name.required': 'Antre non w pou w kontinye.',
    'home.done': '{n}% fini', 'home.none': 'Pa gen okenn abitid', 'home.sub': 'Fè jodi a : {done}/{total}',
    'home.rituals': 'Abitid jodi a', 'home.agenda': 'Ajanda jodi a', 'home.finance': 'Finans & Bidjè', 'home.today': 'Jodi a', 'home.month': 'Mwa sa a', 'home.remaining': 'Ki rete',
    'home.savingsMonth': 'Epay nèt mwa sa a', 'home.savingsTotal': 'Epay disponib', 'home.goal': 'Objektif epay mwa a', 'home.limit': 'Limit {amount}', 'home.limitOver': 'Limit depase',
    'home.noRituals': 'Pa gen abitid pou jodi a.', 'home.noAgenda': 'Pa gen anyen ki planifye jodi a.', 'home.planIt': 'Planifye', 'home.more': '+ {n} lòt',
    'habits.title': 'Abitid', 'habits.sub': 'Bati disiplin ou chak jou', 'habits.history': 'Istwa', 'habits.allHabits': 'Tout abitid yo', 'habits.hint': 'Peze sou yon kare pou wè detay',
    'legend.less': 'Mwens', 'legend.more': 'Plis', 'hm.streak': 'Seri aktyèl', 'hm.best': 'Pi bon seri', 'hm.active': 'Jou aktif', 'hm.done': 'Fè', 'hm.notDone': 'Pa fè', 'hm.none': 'Pa gen abitid', 'hm.count': '{d}/{t} fè',
    'filter.all': 'Tout', 'filter.habit': 'Abitid', 'filter.task': 'Travay', 'habits.empty': 'Pa gen anyen nan seksyon sa a.', 'type.habit': 'Abitid', 'type.task': 'Travay',
    'habit.new': 'Nouvo objektif', 'habit.edit': 'Modifye', 'habit.ph': 'ex. Bwè 2L dlo, Li 20 paj…', 'field.type': 'Tip', 'type.habitLong': 'Abitid chak jou', 'type.taskLong': 'Travay yon sèl fwa',
    'habit.added': 'Objektif ajoute', 'habit.deleted': 'Objektif efase',
    'cat.Santé': 'Sante & Kò', 'cat.Productivité': 'Pwodiktivite', 'cat.Apprentissage': 'Aprantisaj', 'cat.Personnel': 'Pèsonèl',
    'cat.Nourriture': 'Manje', 'cat.Transport': 'Transpò', 'cat.Factures': 'Faktira', 'cat.Loisirs': 'Lwazi', 'cat.Épargne': 'Epay', 'cat.Autre': 'Lòt',
    'plan.title': 'Kalandriye', 'plan.sub': 'Òganize jounen ou', 'plan.agenda': 'Ajanda', 'plan.count': '{d}/{t} fè', 'plan.quick': 'Ajoute yon travay…',
    'plan.empty': 'Pa gen anyen ki planifye jou sa a.', 'plan.allDay': 'Tout jounen an', 'plan.new': 'Nouvo evènman', 'plan.edit': 'Modifye evènman an', 'plan.ph': 'ex. Randevou, Apèl, Makèt…',
    'plan.start': 'Kòmansman', 'plan.end': 'Fen', 'plan.alert': 'Rapèl', 'plan.alertHint': 'Rapèl la parèt nan lè ou chwazi a lè aplikasyon an louvri oswa enstale sou telefòn ou.',
    'plan.added': 'Evènman planifye', 'plan.deleted': 'Evènman efase', 'plan.prevMonth': 'Mwa anvan', 'plan.nextMonth': 'Mwa apre', 'plan.hasAlert': 'Gen rapèl',
    'alert.none': 'Okenn', 'alert.atTime': 'Nan lè a', 'alert.min': '{n} min anvan', 'alert.hour': '{n} è anvan', 'alert.day': '{n} jou anvan', 'alert.sameDay': 'Menm jou a (09:00)', 'alert.dayBefore': 'Jou anvan (09:00)', 'alert.2days': '2 jou anvan (09:00)',
    'mood.title': 'Mood', 'mood.ask': 'Kijan ou santi w kounye a ?', 'mood.m1': 'Move anpil', 'mood.m2': 'Pa bon', 'mood.m3': 'Konsa konsa', 'mood.m4': 'Byen', 'mood.m5': 'Etonan',
    'mood.notePh': 'Ekri yon ti nòt sou mood ou…', 'mood.photo': 'Foto', 'mood.save': 'Sove nan Nòt', 'mood.saved': 'Sove nan Nòt', 'mood.view': 'Wè',
    'mood.last': 'Dènye mood : {mood} • {time}', 'mood.noteTitle': 'Mood : {mood}', 'plan.color': 'Koulè', 'note.photo': 'Foto', 'toast.photoFail': 'Pa ka chaje foto sa a', 'toast.moodSaved': 'Mood sove nan Nòt',
    'rem.title': 'Rapèl', 'rem.allDay': 'Tout jounen an', 'rem.done': 'Fini', 'rem.ok': 'OK',
    'notes.title': 'Nòt', 'notes.sub': 'Lide w, lis ak panse w yo', 'notes.search': 'Chèche', 'notes.pinned': 'Epingle', 'notes.today': 'Jodi a', 'notes.week': '7 dènye jou yo', 'notes.earlier': 'Pi ansyen',
    'notes.empty': 'Pa gen nòt. Peze « Nouvo » pou kòmanse.', 'notes.noResult': 'Pa gen rezilta.', 'notes.untitled': 'San tit', 'notes.noText': 'Pa gen lòt tèks',
    'note.title': 'Tit', 'note.body': 'Ekri isit la…', 'note.back': 'Retounen nan nòt yo', 'note.pin': 'Epingle', 'note.unpin': 'Retire epengl', 'note.deleted': 'Nòt efase', 'note.saved': 'Sove',
    'exp.title': 'Depans', 'exp.sub': 'Sa w depanse ak sa w mete sou kote', 'exp.totalSpent': 'Total depanse', 'exp.totalSaved': 'Epay nèt mwa a', 'exp.savingsBalance': 'Epay disponib', 'exp.paidBySavings': 'Peye ak epay la',
    'debt.title': 'Dèt', 'debt.iOwe': 'Mwen dwe', 'debt.owedToMe': 'Dèt yo dwe m', 'debt.direction': 'Kalite dèt', 'debt.person': 'Non moun nan', 'debt.original': 'Montan orijinal', 'debt.photo': 'Foto (si ou vle)', 'debt.choosePhoto': 'Chwazi foto', 'debt.removePhoto': 'Retire foto',
    'debt.payment': 'Anrejistre peman', 'debt.paid': 'Peye', 'debt.remaining': 'Rès', 'debt.settled': 'Dèt la fin peye', 'debt.empty': 'Pa gen dèt anrejistre.', 'debt.deleted': 'Dèt efase', 'debt.invalid': 'Montan an pa valab oswa li pi piti pase peman ki anrejistre yo.', 'debt.invalidPayment': 'Peman an dwe plis pase zewo epi li pa dwe depase rès dèt la.', 'debt.deletePayment': 'Efase peman an', 'debt.confirmPaymentDelete': 'Efase peman sa a?', 'debt.separate': 'Dèt ak peman yo pa ajoute otomatikman nan depans oswa epay.', 'debt.monthSummary': 'Rezime mwa ki fini an: {month}',
    'debt.history': 'Istwa peman yo', 'debt.paymentSent': 'Mwen peye', 'debt.paymentReceived': 'Mwen resevwa', 'debt.noPayments': 'Pa gen peman', 'debt.statement': 'Fich PDF', 'debt.receipt': 'Resi PDF', 'debt.pdfTitle': 'Fich dèt', 'debt.pdfDetails': 'Detay', 'debt.pdfOwner': 'Fich la soti nan',
    'debt.congratsPaid': 'Felisitasyon! Ou fin peye dèt ou a nèt.', 'debt.congratsRecipient': 'Felisitasyon {name}! Ou fin peye dèt ou a nèt. Mèsi pou peman ou.', 'debt.pdfDescription': 'Fich pou {name}, ak montan an ak istwa peman yo.', 'debt.pdfReady': 'PDF la pare pou pataje oswa telechaje.', 'debt.pdfDownloadHint': 'Telechaje PDF la pou voye l nan mesaj.', 'debt.download': 'Telechaje', 'debt.share': 'Pataje', 'debt.retry': 'Eseye ankò', 'debt.shareFailed': 'Nou pa t ka pataje l. Ou ka telechaje PDF la.',
    'exp.goals': 'Objektif', 'exp.savingsMonth': 'Epay nèt mwa a', 'exp.dailyLimit': 'Limit depans pa jou', 'exp.history6': '6 dènye mwa yo', 'legend.spent': 'Depans', 'legend.saved': 'Epay nèt', 'legend.withdrawn': 'Epay nèt negatif',
    'exp.all': 'Tout', 'exp.empty': 'Pa gen operasyon pou mwa sa a.', 'exp.noSpend': 'Pa gen depans mwa sa a',
    'goal.none': 'Pa gen objektif defini. Peze « Defini ».', 'goal.left': 'Ou gen {amount} ki rete pou w epay', 'goal.reached': 'Objektif la rive !', 'limit.none': 'Pa gen limit defini.',
    'limit.over': 'Depase ak {amount} jodi a', 'limit.left': 'Ou gen {amount} ki rete jodi a',
    'exp.new': 'Nouvo operasyon', 'exp.edit': 'Modifye operasyon an', 'kind.expense': 'Depans', 'kind.saving': 'Epay', 'field.amount': 'Montan', 'field.desc': 'Deskripsyon',
    'exp.ph': 'ex. Makèt, Restoran, Lajan mete sou kote…', 'field.source': 'Ki kote w ap pran lajan pou depans sa a?', 'source.budget': 'Bidjè', 'source.savings': 'Epay', 'source.explainer': 'Chwazi Epay pou retire montan an nan balans epay ou.', 'source.available': 'Epay disponib : {amount}',
    'err.noSavings': 'Pa gen ase epay (disponib : {amount})', 'err.depositUsed': 'Pa posib : epay sa a deja sèvi pou peye depans.', 'exp.added': 'Depans ajoute', 'saving.added': 'Epay ajoute', 'exp.overLimit': 'Limit depans jodi a depase', 'exp.deleted': 'Operasyon efase', 'exp.fromSavings': 'Epay',
    'goals.title': 'Objektif', 'goals.savings': 'Objektif epay pa mwa', 'goals.savingsPh': '0 = pa gen objektif', 'goals.daily': 'Limit depans pa jou', 'goals.dailyPh': '0 = pa gen limit', 'goals.saved': 'Objektif sove',
    'set.title': 'Paramèt', 'set.name': 'Non ou', 'set.language': 'Lang', 'set.currency': 'Lajan', 'cur.HTG': 'Goud ayisyen (G)', 'cur.USD': 'Dola ameriken ($)', 'cur.EUR': 'Ewo (€)', 'set.budget': 'Bidjè mansyèl vize',
    'set.backup': 'Sovgad', 'set.report': 'Rapò', 'range.month': 'Mwa sa a', 'range.30': '30 dènye jou yo', 'range.90': '90 dènye jou yo', 'range.all': 'Tout istwa a',
    'set.pdf': 'Sove an PDF', 'set.json': 'Kopi JSON', 'set.restore': 'Restore', 'set.pdfHint': 'PDF la se yon rapò ou ka li. Pou restore done w sou yon lòt aparèy, kenbe kopi JSON an tou.',
    'set.reset': 'Remèt tout a zewo', 'set.notif': 'Notifikasyon', 'notif.enable': 'Aktive', 'notif.on': 'Aktive', 'notif.off': 'Etenn', 'notif.localOnly': 'Rapèl lokal sèlman', 'notif.loading': 'Ap verifye…', 'notif.unavailable': 'Sèvis la pa disponib kounye a', 'notif.blocked': 'Bloke nan navigatè a', 'notif.unsupported': 'Pa disponib sou aparèy sa a',
    'notif.hint': 'Aktive notifikasyon yo pou resevwa rapèl menm lè app la fèmen. Sou iPhone, enstale app la sou ekran dakèy la anvan.',
    'notif.promptTitle': 'Èske w vle resevwa rapèl yo?', 'notif.promptBody': 'Dakò resevwa notifikasyon pou rapèl yo ka rive menm lè Space fèmen. Ou ka chanje chwa sa a nenpòt lè nan paramèt telefòn ou.',
    'notif.promptEnable': 'Aktive notifikasyon yo', 'notif.promptLater': 'Pita', 'notif.failed': 'Nou pa t ka aktive notifikasyon yo. Eseye ankò pita.', 'notif.scheduleFail': 'Nou pa t ka senkronize yon rapèl. Verifye koneksyon entènèt la.',
    'notif.personal': 'Bonjou {name}, sonje pran swen sa ki enpòtan pou ou: {message}',
    'toast.currency': 'Lajan chanje (montan yo pa konvèti)', 'toast.budget': 'Bidjè sove', 'toast.storage': 'Espas plen : pa ka sove', 'toast.pdfOk': 'PDF telechaje',
    'toast.pdfFail': 'PDF pa disponib : konekte w sou Entènèt yon premye fwa', 'toast.jsonOk': 'Kopi JSON telechaje', 'toast.restored': 'Done restore', 'toast.badFile': 'Fichye sovgad la pa valid',
    'toast.badJson': 'Gen erè nan fichye JSON an', 'toast.notifOn': 'Notifikasyon aktive', 'toast.notifOff': 'Notifikasyon bloke : otorize yo nan navigatè a', 'toast.generating': 'Ap kreye PDF…',
    'confirm.title': 'Konfimasyon', 'toast.resetFailed': 'Nou pa ka efase done lokal yo.',
    'confirm.import': 'Ranplase tout done w yo ak sa ki nan fichye sa a ?', 'confirm.reset': 'Ou vle efase tout abitid, evènman, nòt, dèt ak depans ou yo ?',
    'quick.title': 'Ajoute', 'quick.habit': 'Abitid oswa travay', 'quick.habitSub': 'Yon abitid pou repete oswa yon travay yon sèl fwa', 'quick.plan': 'Planifye', 'quick.planSub': 'Mete l nan ajanda yon jou',
    'quick.expense': 'Depans oswa epay', 'quick.expenseSub': 'Note yon operasyon lajan', 'quick.note': 'Nòt', 'quick.noteSub': 'Ekri yon lide oswa yon lis',
    'pdf.range': 'Rapò : {label}  •  de {from} a {to}', 'pdf.generated': 'Kreye le {date}', 'pdf.kpi.rate': 'Abitid ki fèt', 'pdf.kpi.active': 'Jou aktif', 'pdf.kpi.spent': 'Depanse', 'pdf.kpi.saved': 'Epay nèt',
    'pdf.habits': 'Abitid', 'pdf.tasks': 'Travay yon sèl fwa', 'pdf.planning': 'Kalandriye', 'pdf.expenses': 'Depans & epay', 'pdf.notes': 'Nòt', 'pdf.col.habit': 'Abitid', 'pdf.col.category': 'Kategori', 'pdf.col.streak': 'Seri',
    'pdf.col.best': 'Pi bon', 'pdf.col.days': 'Jou fè', 'pdf.col.task': 'Travay', 'pdf.col.status': 'Estati', 'pdf.doneOn': 'Fè le {date}', 'pdf.todo': 'Pou fè', 'pdf.doneS': 'Fè', 'pdf.col.time': 'Lè',
    'pdf.col.total': 'Total', 'pdf.col.share': 'Pati', 'pdf.col.date': 'Dat', 'pdf.col.desc': 'Deskripsyon', 'pdf.col.amount': 'Montan', 'pdf.totalSpent': 'Total depanse', 'pdf.totalSavingsPaid': 'Peye ak epay la', 'pdf.savingsBalance': 'Epay disponib',
    'pdf.noHabits': 'Pa gen abitid anrejistre.', 'pdf.noPlan': 'Pa gen evènman nan peryòd sa a.', 'pdf.noNotes': 'Pa gen nòt nan peryòd sa a.', 'pdf.noOps': 'Pa gen operasyon nan peryòd sa a.', 'pdf.page': 'Paj {i} / {n}', 'pdf.viaSavings': '(epay)', 'pdf.allDay': 'Jounen'
  }
};

function detectLang() {
  let saved = null;
  try { saved = localStorage.getItem('space_lang'); } catch (e) { /* ignore */ }
  if (saved && I18N[saved]) return saved;
  const nav = (navigator.language || 'fr').slice(0, 2).toLowerCase();
  return I18N[nav] ? nav : 'fr';
}

let LANG = detectLang();

function t(key, vars) {
  let s = (I18N[LANG] && I18N[LANG][key]) ?? I18N.fr[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
  return s;
}
const catLabel = (c) => t('cat.' + c);

/* ---------- Dates localisées (noms de mois et de jours maîtrisés, même en créole) ---------- */
function weekdayName(dayIndex, short) { return (short ? WEEKDAYS_SHORT : WEEKDAYS)[LANG][dayIndex]; }
function monthName(monthIndex, short) { return (short ? MONTHS_SHORT : MONTHS)[LANG][monthIndex]; }
const capFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function formatLongDate(d) {
  const wd = capFirst(weekdayName(d.getDay()));
  return LANG === 'en' ? `${wd}, ${monthName(d.getMonth())} ${d.getDate()}` : `${wd} ${d.getDate()} ${monthName(d.getMonth())}`;
}
function formatShortDate(d) {
  return LANG === 'en' ? `${monthName(d.getMonth(), true)} ${d.getDate()}` : `${d.getDate()} ${monthName(d.getMonth(), true)}${LANG === 'fr' ? '.' : ''}`;
}
function formatMonthYear(y, m) { return `${monthName(m)} ${y}`; }
const numberLocale = () => NUM_LOCALE[LANG] || 'fr-FR';

/* ---------- Application des traductions au HTML statique ---------- */
function applyI18n(root) {
  root = root || document;
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => { const v = t(el.dataset.i18nAria); el.setAttribute('aria-label', v); el.setAttribute('title', v); });
  document.documentElement.lang = LANG;
  document.title = LANG === 'en' ? 'Space — Habits, Calendar & Spending' : LANG === 'ht' ? 'Space — Abitid, Kalandriye & Depans' : 'Space — Habitudes, Planning & Dépenses';
}

function setLang(code) {
  if (!I18N[code]) return;
  LANG = code;
  try { localStorage.setItem('space_lang', code); } catch (e) { /* ignore */ }
  applyI18n();
}
