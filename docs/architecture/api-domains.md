# API domains

The API is organized around the product's retained core domains:

- identity and access: users, authentication, verification, teams, credentials, and account settings;
- creation: chat, image generation and processing, video, music, audio, and 3D modeling;
- workspace: projects, canvas documents, templates, showcases, tags, uploads and asynchronous task queues;
- growth and commerce: social tasks, promotional assets, referrals, reseller commissions, sign-in rewards, balance accounting, packages, activation codes, payments, and orders;
- platform infrastructure: configuration, menus, storage, notifications, moderation, statistics, and provider integrations.

Standalone long-form writing, novel, screenplay, presentation, and general search surfaces are intentionally outside the active product scope. Historical database migrations remain immutable so existing deployments can still upgrade safely.

New cross-domain behavior should use explicit service interfaces or events instead of accessing another domain's repositories directly.
