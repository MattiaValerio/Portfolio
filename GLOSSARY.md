# Mensa

Servizio interno dell'ufficio: i **Colleghi** segnalano dalla **Postazione mensa** gli **Articoli** esauriti, e **Acquisti** viene avvisato una sola volta per ciascuno.

## Language

**Collega**:
Una delle 10 persone dell'ufficio, identificata per nome senza registrazione.
_Avoid_: Utente, user, dipendente

**Articolo**:
Ciò che può mancare in mensa (caffè, tè, bicchieri, casse d'acqua, ecc.).
_Avoid_: Prodotto, item

**Segnalazione**:
La comunicazione di un **Collega** che un **Articolo** manca, inviata ad **Acquisti**.
_Avoid_: Richiesta, ticket, report

**Invio**:
L'insieme delle **Segnalazioni** che un **Collega** manda in un solo gesto; **Acquisti** lo riceve come una sola mail con l'elenco degli **Articoli**.

**Aperta**:
Stato di una **Segnalazione** inviata e non ancora ordinata; scade da sola se **Acquisti** non la prende in carico.

**Ordinata**:
Stato di una **Segnalazione** che **Acquisti** ha ordinato ma che non è ancora arrivata; l'**Articolo** resta "già segnalato".

**Chiusa**:
Stato di una **Segnalazione** terminata: un **Collega** ha confermato che l'**Articolo** è arrivato, oppure una **Segnalazione** **Aperta** è scaduta.

**Acquisti**:
La direzione che riceve le **Segnalazioni** e si occupa di rifornire gli **Articoli**.
_Avoid_: Direzione, ufficio acquisti

**Postazione mensa**:
Il luogo fisico in cui è esposto il QR che dà accesso al servizio.
_Avoid_: Cucina, break room

**Chiave QR**:
Il segreto contenuto nel QR della **Postazione mensa**; chi lo scansiona ottiene l'accesso.
_Avoid_: Token, password
