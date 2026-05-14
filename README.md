# PulseLedger

PulseLedger is a browser-based setup page for entering all of your financial accounts in one place and turning them into reminders and alerts.

## Run locally

Open [`index.html`](./index.html) in a browser, or serve the folder locally:

```bash
python3 -m http.server 8080
```

Then open <http://localhost:8080>.

## What the page captures

- Profile info such as owner name, base currency, and default reminder lead time
- Bank account records with institution, account name, type, balance, safe minimum balance, renewal date, and notes
- Credit card records with bank, card name, outstanding balance, due date, auto-pay status, reminder lead time, and notes

## Features

- Single setup page for initializing all accounts
- Add and remove multiple account or card rows before saving
- Local browser storage with no backend required
- Automatic alerts for low balances, renewals, and upcoming card due dates
- Browser notifications after permission is granted
- Demo dataset for quick testing

## Notes

- Data is stored in browser `localStorage`
- Notifications work while the page is open
- This is a frontend MVP and does not connect to real bank APIs
