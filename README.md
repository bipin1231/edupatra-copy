# Workpress

A minimal CMS built with Nuxt.

## Deploy to Cloudflare

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/awecode/workpress)

## Configuration

### Site Customization

To update your site name, logo, header menu items, and footer links, edit the configuration in `layers/base/app/app.config.ts`.

```typescript
export default defineAppConfig({
  siteName: 'My Site',
  logoPath: '', // Optional: Path to your logo image
  navigation: {
    menuItems: [
      { label: 'Home', to: '/', order: 0 },
    ],
    footerLinks: {},
    bottomLinks: [
      { label: 'Privacy Policy', to: '/privacy' },
    ],
  },
})
```

## Running Locally

This is a standard Nuxt project. Run it like any Nuxt application:

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev
```

The application will be available at `http://localhost:3000`.

### Additional Commands

```bash
# Build for production
pnpm build

# Preview production build
pnpm preview

# Database migrations
pnpm db:generate  # Generate migrations
pnpm db:migrate   # Run migrations
```

## Technologies

- **[Nuxt](https://nuxt.com)** - The Intuitive Vue Framework
- **[Drizzle ORM](https://orm.drizzle.team/)** - TypeScript ORM for SQL databases
- **[Better Auth](https://better-auth.com)** - Authentication library
- **[AutoAdmin](https://github.com/awecode/autoadmin)** - Auto-generated admin interface
- **[Nuxt Better Auth Layer](https://github.com/awecode/nuxt-better-auth-layer)** - Better Auth integration for Nuxt

## License

MIT
