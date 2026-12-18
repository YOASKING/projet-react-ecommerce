async function lireErreur(reponse) {
  try {
    const data = await reponse.json();
    return data.message || "Une erreur est survenue.";
  } catch {
    return "Une erreur est survenue.";
  }
}

export async function apiConnexion({ identifiant, email, password }) {
  const reponse = await fetch("/api/connexion", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifiant, email, password }),
  });
  if (!reponse.ok) throw new Error(await lireErreur(reponse));
  return reponse.json();
}

export async function apiInscription(payload) {
  const reponse = await fetch("/api/inscription", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!reponse.ok) throw new Error(await lireErreur(reponse));
  return reponse.json();
}
