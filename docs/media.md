# Media Manager and formatted articles

Create a private Cloudflare R2 bucket named `sautilink-newsroom-media`. Bind it to the blog Worker as `NEWSROOM_MEDIA`; add the binding to wrangler.jsonc after the bucket exists. Keep R2 public access off. No SQL migration is required: versioned article content is stored in the existing JSON column; legacy arrays are supported.

Studio supports JPEG, PNG, WebP up to 15 MiB and MP4 up to 100 MiB, basic file signature checks, selection of cover and optional article video, and a Markdown toolbar. Uploaded files remain private until referenced by a published article. No deletion, transcoding, virus scanning, or multi-user authentication in this release. Media listing is limited to the first 100 objects. The editor's preview shows formatted text only. Keep Cloudflare Access or rate limits in front of Studio. Do not store secrets in GitHub.

Uploads use a bounded FixedLengthStream to R2 with file signature validation. Studio reports upload progress and checks size before sending. Cloudflare plan request limits still apply; larger videos require multipart uploads. No changes to D1 or existing objects.
