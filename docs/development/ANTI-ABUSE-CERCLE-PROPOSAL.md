# Cercle : proposition de plafonds anti-abus

Issue #12. **Proposition chiffrée à valider par Axel avant tout code.** Aucun plafond n'est aujourd'hui appliqué (voir `0098`, « no social quotas or cooldowns »). Contexte : cercle de 7 à 10 adultes qui se connaissent, donc le risque réel est un client modifié ou un bug qui répète une action, pas un spammeur anonyme. Les plafonds doivent rester invisibles pour un usage normal.

## Principes (repris de l'issue)

- Un replay réseau légitime (même `clientRequestId`) renvoie le résultat déjà obtenu et **ne compte pas** dans le plafond. L'idempotence passe avant la limitation.
- On ne limite jamais : recevoir, refuser, bloquer, retirer un ami, révoquer une invitation.
- Aucun score caché, aucun profilage. Le contrôle se fait côté serveur (RPC), l'interface ne fait que l'expliquer.
- Un plafond protège contre l'erreur et la répétition, il ne punit pas : il se libère tout seul (fenêtre glissante).

## Plafonds proposés

| Action                                                        | Plafond proposé                                      | Fenêtre         | Pourquoi                                                                             |
| ------------------------------------------------------------- | ---------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------ |
| Créer une invitation privée                                   | 5 invitations actives en même temps, 10 créations    | 24 h glissantes | évite l'accumulation de codes oubliés ; 5 couvre largement un cercle de 10           |
| Demande d'ami par identifiant                                 | 20 demandes envoyées                                 | 24 h glissantes | un usage normal en fait 1 à 3                                                        |
| Nouvelle demande à la même personne après refus ou annulation | 1 fois, puis pause de 7 jours                        | par paire       | évite de relancer quelqu'un qui a refusé, sans l'en informer précisément             |
| Encouragement prédéfini                                       | 3 par destinataire, 30 au total                      | 24 h glissantes | un encouragement par séance suffit, c'est une pression douce, pas un fil de messages |
| Demande de soutien                                            | 3 demandes, et une seule en attente par destinataire | 24 h glissantes | le soutien reste un geste rare                                                       |

Ces chiffres sont volontairement larges. On pourra les resserrer après la bêta si les compteurs montrent un usage anormal.

## Messages affichés

- Message neutre qui explique l'impact et la suite : « Vous avez atteint la limite pour aujourd'hui. Vous pourrez réessayer demain. »
- Pour la pause de 7 jours après un refus : message générique, jamais « cette personne a refusé », pour ne pas révéler son choix ni un blocage.
- Jamais de message qui dise qui a bloqué qui.

## Métriques minimales

Un compteur agrégé par type d'action et par jour (nombre de plafonds atteints), sans identifiant de personne. Servirait seulement à décider si les chiffres sont trop serrés ou trop larges.

## Mise en œuvre une fois validé

1. Migration après `0108` : table privée de comptage par personne et action (horodatages, purge après 48 h), fonction de contrôle appelée par les RPC existantes **après** la vérification d'idempotence.
2. Code d'erreur stable pour « plafond atteint », ajouté à `public-errors.ts`.
3. Tests pgTAP : plafond atteint puis libéré, replay qui ne compte pas, blocage et refus jamais limités, aucune fuite sur l'état de l'autre personne.
4. Un test E2E d'affichage du message.

## Point de coordination

Le social V2 (posts, commentaires, défis, sorties) est refait par le fil conformité au CDC. Les mêmes plafonds devront s'appliquer à ces nouvelles actions (publier, commenter, inviter à un défi), à définir avec lui une fois les règles ci-dessus validées.
