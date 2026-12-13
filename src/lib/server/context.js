// Build context. Netlify sets CONTEXT=production for the live site; deploy previews, branch deploys and local
// builds are «preview»: they show the demo object, journal drafts and ⟦…⟧ placeholders for the owner to fill in.
// LIVE=1 forces the production look locally (check before merging).
export const LIVE = process.env.CONTEXT === 'production' || process.env.LIVE === '1';
export const PREVIEW = !LIVE;
