# Leadsender Test Task: Express API + GramJS

Minimal REST backend prototype using Express and GramJS (telegram) with a file-based session.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env` in the project root (you can use `.env.example` as a template):

```bash
cp .env.example .env
```

Then fill in:

```env
TELEGRAM_API_ID=your_real_api_id
TELEGRAM_API_HASH=your_real_api_hash
PORT=3000
TELEGRAM_SESSION_FILE=session.txt
```

`TELEGRAM_API_ID` and `TELEGRAM_API_HASH` can be obtained from `https://my.telegram.org`.

## Running

```bash
npm start
```

Behaviour on first start:

- If `session.txt` does **not** exist, authorization will start in the terminal:
  - You will be asked for your phone number
  - You will be asked for the code from Telegram
  - Optionally you may be asked for 2FA password
  - On success, the session string is saved to `session.txt`
- On subsequent starts, the session is reused and no interaction is required.

## Endpoints

### GET `/auth/status`

Response:

```json
{ "authorized": true }
```

or

```json
{ "authorized": false }
```

### POST `/messages/send`

Request body (по номеру телефона):

```json
{
  "phone": "+79993332211",
  "message": "Привет!"
}
```

Или (по `@username`):

```json
{
  "username": "@someuser",
  "message": "Привет!"
}
```

Обязательно должен быть указан либо `phone`, либо `username`.

Successful response:

```json
{
  "success": true,
  "sentTo": "+79993332211"
}
```

Error response:

```json
{
  "success": false,
  "error": "ERROR_CODE"
}
```

Possible `ERROR_CODE` values:

- `UNAUTHORIZED`
- `TARGET_REQUIRED`
- `INVALID_PHONE`
- `INVALID_USERNAME`
- `INVALID_MESSAGE`
- `USER_NOT_FOUND`
- `FLOOD_WAIT`
- `TELEGRAM_API_ERROR`
- `INTERNAL_SERVER_ERROR`

## Browser test page

For quick manual testing without Postman, a small static page is available:

- URL: `http://localhost:3000/test.html`

Features:

- Button **"Проверить авторизацию"**:
  - Calls `GET /auth/status`
  - Shows current authorization status near "Статус"
- Form with:
  - `Телефон` — optional, for sending by phone number
  - `Username` — optional, for sending by `@username` when phone is empty
  - `Сообщение` — message text
  - Button **"Отправить сообщение"** — calls `POST /messages/send`
- Log area at the bottom:
  - Shows all requests and responses with timestamps
