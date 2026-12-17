# Deploy ShopEZ to Render

ShopEZ can run as one Render web service. The Express server serves both the built Vite app and the `/api` routes.

## 1. Prepare MongoDB Atlas

- Use the existing Atlas cluster and `shopez` database.
- In Atlas **Network Access**, allow Render's outbound IP addresses for the service's region. Avoid `0.0.0.0/0` for a production database.
- Keep the Atlas database username/password private. URL-encode special characters in the password when used in the connection URI.

## 2. Create the Render service

1. Push the project to GitHub's `main` branch.
2. In Render, choose **New → Blueprint** and connect the `RohithAnupoju18/Shopez` repository.
3. Review the `shopez` web service from `render.yaml`.
4. When prompted, enter `MONGO_URI` using the Atlas connection URI for the `shopez` database. Render generates `JWT_SECRET`.
5. Apply the Blueprint and wait for the first deployment to finish.

Render builds the client and starts the API with the production configuration. The health endpoint is `/api/health`; the deployed `onrender.com` URL serves the application.

## 3. Seed demo data only if needed

The demo seed script deletes all ShopEZ application collections before inserting sample data. Do not run `npm run seed` against a database containing data you want to keep. Avoid demo accounts and sample data in a production store.

## Troubleshooting

- If the health check fails, inspect the Render deploy logs and confirm `MONGO_URI` is set and Atlas allows the service's outbound IPs.
- If the app loads but catalog requests fail, check the API logs and confirm the deployment completed with `NODE_ENV=production`.
- Render's free web-service plan has platform limitations; see [Render's free-instance details](https://render.com/docs/free).
