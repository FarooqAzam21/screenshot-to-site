# Screenshot to Site

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2bfffc3e-061f-4f7c-8b6c-e80fd6b87e9c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Local store manager

This local-first prototype uses Node's built-in SQLite database. Use Node 22.13 or newer.

```sh
npm install --legacy-peer-deps --no-package-lock
npm run admin:setup
npm run dev -- --host 127.0.0.1
```

`admin:setup` securely prompts for a new password and stores only a salted password hash. The local manager accepts only `azamfarooq891@gmail.com`; there is no public registration. Open `/admin` on the local URL printed by Vite.

Products, image uploads, the local admin hash, and the session secret are kept under the ignored `data/` directory. Back up that directory if you want to keep the local catalog. This prototype is not connected to Supabase; configure and migrate it only after local testing.
