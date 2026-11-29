# Newsroom Studio setup

The public site works without Studio bindings. The Studio API is disabled until both are present.

1. Create D1 database `sautilink-newsroom` in the Cloudflare account that owns the blog Worker.
2. Run `migrations/0001_articles.sql` against that database (D1 console or Wrangler migrations).
3. Add the D1 binding `NEWSROOM_DB` to Worker `blog`. Record its actual database UUID in wrangler.jsonc under d1_databases to retain the binding across repository deployments. Do not use a fake UUID.
4. In Worker Settings > Variables and Secrets add `STUDIO_ADMIN_TOKEN` as an encrypted Secret. Use a randomly generated token of at least 32 characters (prefer 64 hex characters). Never commit or share it in chat.
5. Redeploy and visit https://blog.sautilink.com/studio. Sign in with that token. Use a test draft before publishing real content.
6. For production add Cloudflare Access protection or rate limiting on /studio and /studio/*; restrict staff access. The shared token is an interim single-administrator mechanism, not multi-user identity or RBAC.

Studio currently manages new text articles and existing illustrations, not the seven legacy bundled entries. Drafts are not public. Published entries can appear in public listing, archive, search, sitemap and feeds. Public cache may delay changes. No R2 uploads, scheduling, job applications or author roles yet.
