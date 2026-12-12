# Classic Villa Mahabaleshwar

## Run
Extract the ZIP and open `index.html` (website) or `admin.html` (owner dashboard).
Keep all files and the `assets/` folder together (fonts are in `assets/fonts/`).

## WhatsApp enquiry
Submitting the form opens WhatsApp to +91 94052 50250 with the guest's details filled in.
The guest must press **Send**; a website cannot send the message by itself.
To change the number, edit `OWNER_WHATSAPP` in `app.js`, and the links and text in `index.html` and `admin.html`.

## Chat assistant
It runs in the browser with fixed answers (see `TOPICS` in `app.js`) and can take a booking enquiry through to WhatsApp.
It is not an AI model; questions it cannot answer are passed to the owner on WhatsApp.

## Limitations
- The dashboard lists only enquiries submitted in the same browser. Guests' enquiries reach the owner on WhatsApp.
- No login, shared database, live availability or payments. Do not use it as the live booking ledger.
- Before launch, confirm guest capacity, facilities, tariff, check-in/out and cancellation policy.
