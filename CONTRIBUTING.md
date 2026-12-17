# Contributing

Thanks for helping improve ShopEZ.

## Local setup

1. Install Node.js 18 or newer and MongoDB, or have a MongoDB Atlas connection.
2. Run `npm run install:all`.
3. Copy `server/.env.example` to `server/.env` and configure `MONGO_URI` and a strong `JWT_SECRET`.
4. Start the API with `npm run server` and the client with `npm run client`.

Do not run `npm run seed` against a database with data you want to preserve; the seed script clears the application's collections.

## Before opening a pull request

- Keep changes focused and follow existing project patterns.
- Run `npm test` and `npm run build --prefix client`.
- Do not commit credentials, private environment files, generated build output, or `node_modules`.
- Include a clear summary, relevant screenshots for UI changes, and any setup or migration notes.

## Pull requests

Use the pull request template and explain the behavior changed, how it was tested, and any known limitations.
