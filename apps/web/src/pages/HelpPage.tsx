export function HelpPage() {
  return (
    <section aria-labelledby="help-title">
      <h1 id="help-title">Aide</h1>
      <h2>À quoi sert Myrte ?</h2>
      <p>
        Myrte aide à observer ce qui était prévu, ce qui s’est réellement passé et ce qui revient
        dans votre organisation. L’application ne construit pas de programme d’entraînement à votre
        place.
      </p>
      <h2>Une séance modifiée ou annulée est-elle un échec ?</h2>
      <p>
        Non. Une adaptation, un déplacement ou une annulation est enregistré comme une information
        de contexte, sans score de réussite ou d’échec.
      </p>
      <h2>Le Cercle est-il obligatoire ?</h2>
      <p>
        Non. Myrte reste utilisable sans ami. Les relations nécessitent une acceptation et les
        informations visibles dépendent de vos réglages de partage.
      </p>
      <h2>Que se passe-t-il hors ligne ?</h2>
      <p>
        Les saisies compatibles peuvent être conservées temporairement sur cet appareil pendant au
        maximum 7 jours. Myrte indique explicitement qu’elles ne sont pas encore enregistrées sur le
        serveur.
      </p>
      <h2>Retrouver une modification ou un report commencé</h2>
      <p>
        Lorsque vous modifiez une séance prévue, Myrte peut garder les changements en cours sur cet
        appareil : horaire, activité, mesures et raisons d’un report. Vous pouvez enregistrer ce
        brouillon immédiatement avant de quitter la page.
      </p>
      <p>
        Si la séance a changé entre-temps sur le serveur, le brouillon reste accessible mais ne peut
        pas écraser la version récente. Une modification ou suppression dont le résultat réseau est
        incertain ne sera pas relancée automatiquement. Vérifiez l’état de la séance avant une
        nouvelle opération, et exportez votre copie locale depuis « Mes données » si besoin.
      </p>
      <h2>Reprendre un résultat de séance inachevé</h2>
      <p>
        Si vous commencez à renseigner une séance puis quittez la page, Myrte peut retrouver votre
        brouillon de durée, de ressenti et d’adaptations sur le même appareil. Vous pouvez aussi
        l’enregistrer immédiatement depuis la page de résultat.
      </p>
      <p>
        Si la séance a été modifiée sur le serveur entre-temps, Myrte conserve votre copie locale
        mais ne remplace pas automatiquement la nouvelle version. Utilisez « Mes données » pour
        sauvegarder vos réponses avant de reprendre. Un résultat déjà en attente de synchronisation
        bloque un nouvel envoi ; actualisez l’état de la séance après synchronisation.
      </p>
      <h2>Si la connexion coupe pendant un enregistrement</h2>
      <p>
        Une réponse perdue ne signifie pas forcément que le serveur n’a rien reçu. Sur les séances,
        activités spontanées, résultats et bilans, Myrte peut vous proposer « Conserver cette
        tentative sur cet appareil ». Cette action est volontaire : elle conserve la tentative
        d’origine et son identifiant de requête, mais ne la renvoie pas automatiquement. Une réponse
        perdue peut correspondre à une saisie déjà acceptée par le serveur. Utilisez la vérification
        en lecture seule du suivi de synchronisation avant de décider de retirer la copie locale.
      </p>
      <p>
        Vous pouvez suivre les saisies en attente dans l’indicateur de synchronisation. Une entrée
        en conflit demande de revoir les données côté serveur : Myrte ne remplace pas
        automatiquement une version différente.
      </p>
      <h2>Quelle différence entre une saisie hors ligne et une réponse perdue ?</h2>
      <p>
        Une saisie créée directement sans réseau reste en attente et peut être envoyée à la
        reconnexion. Une saisie dont l’envoi a déjà été tenté, mais dont la réponse est incertaine,
        nécessite une vérification sur le serveur plutôt qu’un second envoi automatique. Dans les
        deux cas, conservez votre copie locale tant que la situation n’est pas résolue.
      </p>
      <h2>Vérifier une saisie sans confirmation</h2>
      <p>
        Si le serveur répond sans confirmer une saisie, Myrte conserve la copie locale. Le suivi de
        synchronisation permet de rechercher la même opération sur le serveur, sans la renvoyer.
      </p>
      <p>
        Une absence de correspondance ne prouve pas que le serveur n’a rien reçu. Vous pouvez
        exporter vos données locales avant de choisir de retirer une copie.
      </p>
      <h2>Pourquoi mon bilan hebdomadaire est-il temporairement bloqué ?</h2>
      <p>
        Un même bilan peut avoir été conservé sur cet appareil en attendant la synchronisation.
        Myrte bloque un nouvel envoi pour cette semaine afin de ne pas créer une deuxième tentative,
        notamment si une première réponse du serveur a été perdue.
      </p>
      <p>
        Un bilan préparé entièrement hors ligne peut être modifié avant sa première tentative
        d’envoi. En revanche, si une synchronisation a déjà été essayée, Myrte conserve exactement
        la version envoyée et son identifiant. Vérifiez le suivi de synchronisation avant de
        reprendre ; une autre semaine reste indépendante.
      </p>
      <h2>Activités accessibles hors ligne</h2>
      <p>
        Après une première consultation en ligne, Myrte conserve temporairement sur cet appareil les
        activités disponibles pour votre compte. Cela permet de noter certaines activités même quand
        le catalogue du serveur ne répond plus. Les données restent liées au compte et sont
        supprimées lors de la déconnexion.
      </p>
      <h2>Conserver mes saisies avant une déconnexion</h2>
      <p>
        Les brouillons et opérations locales ne sont pas des sauvegardes serveur. Vous pouvez
        télécharger une copie depuis « Mes données » avant de quitter la session. Les saisies encore
        locales peuvent être supprimées à l’expiration du délai de conservation de sept jours, même
        sans synchronisation.
      </p>
      <h2>Notifications</h2>
      <p>
        La permission du navigateur n’est demandée qu’après une action explicite. Vous pouvez
        désactiver les catégories et définir une plage de silence.
      </p>
      <h2>Données et étude</h2>
      <p>
        L’espace Étude est séparé des fonctions permanentes du produit. Les fonctions d’export sont
        accessibles dans Mes données. Le retrait de l’étude et la suppression complète du compte
        restent deux actions distinctes.
      </p>
    </section>
  );
}
