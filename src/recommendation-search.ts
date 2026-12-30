export function getRecommendationMatches<
  T extends { name: string; description: string },
>(
  resources: T[],
  query: string,
  synonyms: Record<string, string[]>,
  recommendationTags: Record<string, string[]> = {},
) {
  const commonWords = new Set([
    "ich",
    "möchte",
    "moechte",
    "will",
    "wollen",
    "brauche",
    "braucht",
    "übermitteln",
    "senden",
    "austauschen",
    "erfassen",
    "dokumentieren",
    "patient",
    "patienten",
    "patientin",
    "daten",
    "information",
    "informationen",
    "für",
    "fuer",
    "und",
    "der",
    "die",
    "das",
    "den",
    "dem",
    "eine",
    "einen",
    "einer",
    "mit",
    "von",
    "zu",
    "im",
    "in",
    "am",
    "als",
    "wie",
    "zum",
    "zur",
    "des",
    "from",
    "the",
    "and",
    "to",
    "for",
    "a",
    "an",
    "with",
  ]);
  const tokenize = (value: string) =>
    value.toLocaleLowerCase("de").match(/[\\p{L}\\p{N}]+/gu) ?? [];
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];
  const usefulTokens = tokens.filter(
    (token) => token.length > 2 && !commonWords.has(token),
  );
  if (usefulTokens.length === 0) return [];
  return resources
    .map((resource) => {
      const nameTerms = [resource.name, ...(synonyms[resource.name] ?? [])];
      const descriptionTerms = [resource.description];
      const recommendationTerms = recommendationTags[resource.name] ?? [];
      const getMatches = (terms: string[]) => [
        ...new Set(
          usefulTokens.filter((token) =>
            terms.some((term) =>
              tokenize(term).some(
                (termToken) =>
                  termToken.includes(token) || token.includes(termToken),
              ),
            ),
          ),
        ),
      ];
      const nameMatches = getMatches(nameTerms);
      const descriptionMatches = getMatches(descriptionTerms);
      const recommendationMatches = getMatches(recommendationTerms);
      const direct = usefulTokens.some((token) =>
        resource.name.toLocaleLowerCase().includes(token),
      )
        ? 4
        : 0;
      const score =
        nameMatches.length * 3 +
        recommendationMatches.length * 2 +
        descriptionMatches.length +
        direct;
      const reasons = [...new Set([...nameMatches, ...recommendationMatches])];
      return { resource, score, reasons };
    })
    .filter((item) => item.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score || a.resource.name.localeCompare(b.resource.name),
    )
    .slice(0, 5);
}
