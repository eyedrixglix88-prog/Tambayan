TAMBAYAN — ANDROID SETUP GUIDE
================================

WHAT YOU GET
- Responsive black-and-gold social community website
- Public email/password registration and login
- Community feed, image/file attachments, likes, post deletion
- Community chat with Supabase Realtime
- Protected admin role (set manually by database owner)
- Supabase database/storage security policies

IMPORTANT
This is a working starter, not a finished commercial social network.
It has a shared community chat, not private one-to-one inboxes yet.
Likes are recorded; a like count is not yet displayed.
The admin panel currently lists members; moderation tools can be added next.
Never share your Supabase service_role key. Only use the anon/publishable key in app.js.
Free service quotas apply. Moderate uploads and user content.

PART A — CREATE SUPABASE PROJECT
1. On Android Chrome, visit https://supabase.com and sign in.
2. Create a new project. Save the database password privately.
3. Wait until the project is ready.
4. Open Project Settings > API (or Data API / API Keys depending on dashboard version).
5. Copy the Project URL.
6. Copy the anon/public key (or publishable key). NEVER copy service_role/secret key.
7. In this ZIP, open app.js in a text editor. Replace:
   PASTE_YOUR_SUPABASE_PROJECT_URL_HERE
   PASTE_YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY_HERE
   with the values you copied. Keep the quotation marks.
8. In Supabase, open SQL Editor > New query.
9. Open supabase_schema.sql from this ZIP, copy all contents, paste into SQL Editor, and Run.
10. Register your own Tambayan account from the deployed website (after deployment).
11. In Supabase SQL Editor, run this command with your real email:
    update public.profiles p set role='admin'
    from auth.users u where p.id=u.id and u.email='YOUR_EMAIL_HERE';
    Replace YOUR_EMAIL_HERE. This grants admin access to your account only.

PART B — PUBLISH FREE WITH CLOUDFLARE PAGES (DIRECT UPLOAD)
1. Visit https://dash.cloudflare.com and create/sign in to an account.
2. Open Workers & Pages > Create application > Pages > Upload assets
   (dashboard wording can change; choose the Pages direct-upload option).
3. Give the project the name tambayan-community.
4. Upload the website files: index.html, style.css, app.js.
   Upload the three files themselves at the project root, not inside a nested folder.
5. Deploy. Cloudflare gives you an address like:
   https://tambayan-community.pages.dev
6. Open the address on your phone and test registration/login.

If Cloudflare's dashboard only offers Git integration:
- Create a GitHub repository named tambayan.
- Upload index.html, style.css and app.js to the repository root.
- In Cloudflare Pages choose Connect to Git, select that repository, framework preset None,
  build command blank, output directory / (or the root directory setting shown).
- Deploy.

PART C — AUTH EMAIL SETTINGS
1. In Supabase Authentication > URL Configuration, set Site URL to your exact
   https://YOUR-PROJECT.pages.dev address.
2. Add that same address to Redirect URLs if required.
3. Check Authentication > Providers > Email. For production, keep email confirmation enabled.
4. Configure an SMTP provider before expecting reliable confirmation emails at scale;
   default email service has sending limits.

PART D — TEST
- Create a new account.
- Confirm email if prompted, then log in.
- Create a text post.
- Upload a small JPG or PDF attachment.
- Open a second browser/session with another test account and send a chat message.
- Verify signed-in users can read community posts and chat.
- Verify members cannot edit another member's profile or delete another member's posts.
- Grant your account admin role using the SQL above.

TROUBLESHOOTING
- "Setup needed": app.js still contains placeholder URL/key.
- "Invalid API key": use anon/public or publishable key, not service_role.
- No profile row: rerun the schema trigger setup and check Supabase Logs.
- Email confirmation link fails: correct Site URL and Redirect URLs.
- Upload denied: ensure schema storage policies ran and file is <=10 MB with allowed type.
- Realtime chat not updating: ensure messages and posts are enabled in Database > Publications > supabase_realtime.
- Blank page: check that index.html, style.css, app.js are all at project root.

SAFETY / MODERATION
- Never publish private keys or database passwords.
- Do not allow executable uploads. Current bucket allows images, PDF, TXT and ZIP only.
- Add reporting, rate limits, anti-spam and private-message authorization before opening to a large public audience.
- Back up data and review Supabase/Cloudflare free-plan limits regularly.
