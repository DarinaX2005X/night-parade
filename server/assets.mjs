// The one rule for what a visitor may download. The local server asks it for every request
// and the publishing step asks it for every file, so a new file is private until it fits here.
// Every path segment is spelled out: a dot file, a parent folder or a server file never matches.
const pattern = /^(?:index\.html|[\w-]+\.css|src\/(?:[\w-]+\/){0,4}[\w-]+(?:\.[\w-]+)*\.(?:css|mjs|js|json|png|webp|svg)|art\/(?:[\w-]+\/){0,2}[\w-]+\.(?:svg|woff2|png|webp|json))$/

export const isPublic = path => pattern.test(path)

// Every name the production build may contain. Built files carry a hash of their content.
export const isBuilt = path => /^(?:index\.html|licences\.txt|assets\/[\w.-]+-[A-Za-z0-9]{8,10}\.(?:js|css|woff2|svg|png|webp))$/.test(path)
