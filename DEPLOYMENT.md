# Deploy su Coolify

Il portfolio viene eseguito come server Next.js standalone in un container Node.js.
Il contatto continua a usare Resend; non richiede servizi Vercel o database.
La build multi-stage è inclusa in `docker-compose.yaml` tramite
`build.dockerfile_inline`: non serve un Dockerfile separato.
È richiesto Docker Compose 2.17 o successivo.

## Configurazione

1. Pubblica queste modifiche nel repository GitHub e crea un'applicazione Coolify
   collegata al repository e al branch da distribuire.
2. Seleziona il build pack **Docker Compose**, Base Directory `/`, Compose
   Location `/docker-compose.yaml`. Il contesto deve essere la
   radice del monorepo, non `apps/web`.
3. Inserisci il dominio `https://mattiavalerio.dev` e anche
   `https://www.mattiavalerio.dev` sul servizio **web**, entrambi diretti alla porta interna 3000.
   Next.js reindirizza permanentemente www al dominio principale.
4. Aggiungi le variabili seguenti come variabili **runtime**, senza renderle
   disponibili al build e senza inserirle nel repository:

   ```dotenv
   RESEND_API_KEY=<chiave già utilizzata in produzione>
   RESEND_FROM_EMAIL=contact@mattiavalerio.dev
   RESEND_TO_EMAIL=mattiavalerio.dev@gmail.com
   ```

5. Avvia il deploy. Non sono necessari volumi persistenti né una porta pubblicata
   direttamente sul VPS. Il proxy Coolify gestisce HTTPS e l'accesso al container.
   Se abiliti l'health check di Coolify, usa GET `/api/health` sulla porta 3000.

## Passaggio da Vercel

1. Mantieni Vercel attivo durante la prima distribuzione. Verifica prima il
   container tramite un dominio temporaneo configurato su Coolify.
2. Verifica home, `/it`, `/en`, risorse statiche, immagini, sitemap e un invio
   reale del modulo contatti. Controlla che il mittente sia verificato su Resend.
3. Sostituisci i record DNS che puntano a Vercel con quelli del VPS per il dominio
   principale e www. Rimuovi eventuali record AAAA obsoleti se il VPS non usa IPv6.
   Mantieni i record di posta e di verifica Resend. Se il DNS è gestito da Vercel,
   trasferiscilo prima di dismettere il servizio.
4. Attendi la propagazione DNS e verifica il certificato HTTPS di entrambi i
   domini, il redirect www con percorso e query, e nuovamente il modulo contatti.
5. Quando il traffico arriva al VPS e le verifiche sono passate, scollega i domini
   e rimuovi il progetto da Vercel. Disattiva eventuali integrazioni di deploy
   Vercel del repository. Conserva una copia delle variabili prima di rimuoverlo.

## Verifica Docker locale

```sh
docker compose --env-file /percorso/sicuro/portfolio.env build
docker compose --env-file /percorso/sicuro/portfolio.env run --rm -p 127.0.0.1:3000:3000 web
```

Apri `http://localhost:3000` e `http://localhost:3000/api/health`.
Il file delle variabili deve rimanere fuori dal repository.
Su Coolify usa il deploy Compose normale: il proxy accede alla porta 3000
tramite `expose`, senza pubblicarla direttamente sull'host.
