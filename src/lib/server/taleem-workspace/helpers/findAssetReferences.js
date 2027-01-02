function referencesAsset(value, names) {
  if (typeof value === 'string') {
    if (names.has(value)) return true;
    if (/^(data:|blob:)/i.test(value)) return false;

    try {
      const url = new URL(value, 'https://taleem.invalid/');
      const fileName = decodeURIComponent(url.pathname.split('/').pop());
      return names.has(fileName);
    } catch {
      return false;
    }
  }

  return value !== null && typeof value === 'object'
    && Object.values(value).some(item => referencesAsset(item, names));
}

export async function findAssetReferences(prisma, assetNames) {
  const names = new Set(Array.isArray(assetNames) ? assetNames : [assetNames]);

  const versions = await prisma.deckVersion.findMany({
    where: { body: { not: null } },
    select: { id: true, librarySlug: true, status: true, body: true }
  });

  const publications = await prisma.publicLibrary.findMany({
    select: { librarySlug: true, deckVersionId: true, body: true }
  });

  // Conservatively inspect every JSON string, including historical content.
  return {
    versions: versions.filter(v => referencesAsset(JSON.parse(v.body), names)),
    publications: publications.filter(p => referencesAsset(JSON.parse(p.body), names))
  };
}